#!/usr/bin/env node
/**
 * 本地机器翻译脚本。
 *
 * 设计约束：
 * - 只在开发机运行，产物是提交进仓库的侧车 Markdown；构建与 CI 不联网。
 * - 只译散文，代码块 / 行内代码 / 公式 / URL / HTML 原样保留，落盘前做 AST 结构比对。
 * - 译文带 sourceHash；原文一改，页面和 `--check` 都能看出过期。
 * - reviewed 的译文默认不覆盖，只有 --force 才重写。
 *
 * 用法：
 *   node scripts/translate.mjs --locale en --slug /ai/mcp/introduceMCP/
 *   node scripts/translate.mjs --missing --dry-run
 *   npm run i18n:check
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

import { sourceHash } from '../src/lib/source-hash.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const CONTENT_DIR = join(ROOT, 'src/content/articles');

/** 目标语言。zh-CN 是源语言，不是译文目标 */
const LOCALES = ['en', 'zh-TW'];
const LANGUAGE_NAMES = {
  en: 'English',
  'zh-TW': 'Traditional Chinese (Taiwan)',
};

const DEFAULT_BASE_URL = 'https://api.deepseek.com/v1';
const DEFAULT_MODEL = 'deepseek-chat';
const MAX_CHUNK_CHARS = 8000;
const PERMALINK_PATTERN = /^\/[^\s]*\/$/;
const SOURCE_HASH_PATTERN = /^[a-f0-9]{64}$/;
const TRANSLATED_AT_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const FENCE = /```[\s\S]*?```/g;

const USAGE = `用法：
  node scripts/translate.mjs [--locale en|zh-TW] [--slug <permalink|slug>] [--missing] [--force] [--dry-run]
  npm run i18n:check

  --locale    目标语言，可重复；默认 en 与 zh-TW
  --slug      只处理指定文章，可重复；接受 permalink 或 slug
  --missing   只补缺失，不更新过期译文
  --force     覆盖已有译文（包括 reviewed）
  --dry-run   只打印计划，不联网、不写文件
  --check     只检查覆盖率与过期，不联网

环境变量：
  TRANSLATE_API_KEY    生成模式必填
  TRANSLATE_BASE_URL   OpenAI 兼容接口根路径，默认 ${DEFAULT_BASE_URL}
  TRANSLATE_MODEL      模型名，默认 ${DEFAULT_MODEL}

脚本会先读取仓库根目录的 .env.local / .env（只补未设置的变量），再读 process.env。`;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fail(message) {
  throw new Error(message);
}

function readValue(argv, index, arg, flag) {
  if (arg.includes('=')) return { value: arg.slice(arg.indexOf('=') + 1), next: index };
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) fail(`${flag} 需要一个值`);
  return { value, next: index + 1 };
}

function parseArgs(argv) {
  const opts = {
    locales: [],
    slugs: [],
    missing: false,
    force: false,
    dryRun: false,
    check: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--locale' || arg.startsWith('--locale=')) {
      const { value, next } = readValue(argv, i, arg, '--locale');
      opts.locales.push(value);
      i = next;
    } else if (arg === '--slug' || arg.startsWith('--slug=')) {
      const { value, next } = readValue(argv, i, arg, '--slug');
      opts.slugs.push(value);
      i = next;
    } else if (arg === '--missing') {
      opts.missing = true;
    } else if (arg === '--force') {
      opts.force = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--check') {
      opts.check = true;
    } else {
      fail(`未知参数：${arg}\n\n${USAGE}`);
    }
  }

  if (opts.help) return opts;
  if (opts.locales.length === 0) opts.locales = [...LOCALES];
  for (const locale of opts.locales) {
    if (!LOCALES.includes(locale)) fail(`不支持的目标语言：${locale}`);
  }
  return opts;
}

async function loadDotEnv() {
  // 不引入 dotenv：只读仓库根目录的两份文件，且不覆盖外部已设置的变量
  for (const name of ['.env.local', '.env']) {
    let text;
    try {
      text = await readFile(join(ROOT, name), 'utf8');
    } catch {
      continue;
    }
    for (const line of text.split('\n')) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      let value = match[2].trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (process.env[match[1]] === undefined) process.env[match[1]] = value;
    }
  }
}

function todayInShanghai() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function toDateString(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

function localeFromFileName(relativePath) {
  const base = basename(relativePath);
  for (const locale of LOCALES) {
    if (base.endsWith(`.${locale}.md`)) return locale;
  }
  return undefined;
}

function hasTopLevelHeading(body) {
  return /^#\s/m.test(body.replace(FENCE, ''));
}

async function collectMarkdown(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) return collectMarkdown(full);
      if (!entry.isFile() || !entry.name.endsWith('.md')) return [];
      return [full];
    }),
  );
  return files.flat();
}

function hashSource(source) {
  return sourceHash({
    title: source.title,
    description: source.description,
    body: source.body,
  });
}

function validateSourceRecord(source, issues) {
  const at = source.rel;
  if (!PERMALINK_PATTERN.test(source.permalink)) {
    issues.push(`${at}: permalink 必须以 / 开头和结尾`);
  }
  if (!source.title) issues.push(`${at}: 缺少 title`);
  if (!source.description) issues.push(`${at}: 缺少 description`);
  if (!source.date) issues.push(`${at}: 缺少 date`);
  if (!source.body.trim()) issues.push(`${at}: 正文为空`);
  if (hasTopLevelHeading(source.body)) issues.push(`${at}: 正文出现一级标题`);
}

function validateTranslationRecord(translation, data, issues) {
  const at = translation.rel;
  if (!PERMALINK_PATTERN.test(translation.translationOf)) {
    issues.push(`${at}: translationOf 必须是原文 permalink`);
  }
  if (String(data.locale ?? '') !== translation.locale) {
    issues.push(`${at}: locale 必须是 "${translation.locale}"，与文件名后缀一致`);
  }
  if (!translation.title) issues.push(`${at}: 缺少译好的 title`);
  if (!translation.description) issues.push(`${at}: 缺少译好的 description`);
  if (!SOURCE_HASH_PATTERN.test(translation.sourceHash)) {
    issues.push(`${at}: sourceHash 必须是 64 位小写十六进制`);
  }
  if (data.reviewed !== undefined && typeof data.reviewed !== 'boolean') {
    issues.push(`${at}: reviewed 必须是布尔值`);
  }
  if (
    data.translatedAt !== undefined &&
    !TRANSLATED_AT_PATTERN.test(toDateString(data.translatedAt))
  ) {
    issues.push(`${at}: translatedAt 必须是 YYYY-MM-DD`);
  }
  for (const field of ['permalink', 'date', 'categories', 'tags']) {
    if (data[field] !== undefined) issues.push(`${at}: 译文不应写 ${field}`);
  }
  if (!translation.body.trim()) issues.push(`${at}: 译文正文为空`);
  if (hasTopLevelHeading(translation.body)) issues.push(`${at}: 译文出现一级标题`);
}

/**
 * 读取原文与译文，报告重复 / 孤儿 / 字段问题。
 * 返回的 issues 为空才能生成；--check 会把这些也一并打印。
 */
async function loadCorpus() {
  const files = (await collectMarkdown(CONTENT_DIR)).sort();
  const sources = [];
  const translations = [];
  const issues = [];

  for (const filePath of files) {
    const rel = filePath.slice(CONTENT_DIR.length + 1).split('\\').join('/');
    const raw = await readFile(filePath, 'utf8');
    const { data, content } = matter(raw);
    const suffix = localeFromFileName(rel);

    if (data.translationOf !== undefined) {
      if (!suffix) {
        issues.push(`${rel}: 译文文件名缺少 .en.md / .zh-TW.md 后缀`);
        continue;
      }
      const translation = {
        rel,
        filePath,
        locale: suffix,
        translationOf: String(data.translationOf ?? ''),
        title: String(data.title ?? ''),
        description: String(data.description ?? ''),
        body: content,
        sourceHash: String(data.sourceHash ?? ''),
        engine: data.engine === undefined ? undefined : String(data.engine),
        translatedAt: data.translatedAt === undefined ? undefined : toDateString(data.translatedAt),
        reviewed: data.reviewed === true,
        source: undefined,
        stale: false,
      };
      validateTranslationRecord(translation, data, issues);
      translations.push(translation);
      continue;
    }

    if (suffix) {
      issues.push(`${rel}: 原文文件名不能以 .${suffix}.md 结尾`);
      continue;
    }

    const permalink = String(data.permalink ?? '');
    const source = {
      rel,
      filePath,
      permalink,
      slug: permalink.replace(/^\/+|\/+$/g, ''),
      title: String(data.title ?? ''),
      description: String(data.description ?? ''),
      body: content,
      date: data.date instanceof Date ? data.date.toISOString() : String(data.date ?? ''),
      updated:
        data.updated instanceof Date
          ? data.updated.toISOString()
          : String(data.updated ?? data.date ?? ''),
    };
    validateSourceRecord(source, issues);
    sources.push(source);
  }

  const byPermalink = new Map();
  for (const source of sources) {
    if (byPermalink.has(source.permalink)) {
      const other = byPermalink.get(source.permalink);
      issues.push(`${source.rel}: permalink 与 ${other.rel} 重复（${source.permalink}）`);
    } else {
      byPermalink.set(source.permalink, source);
    }
  }

  const byKey = new Map();
  for (const translation of translations) {
    const source = byPermalink.get(translation.translationOf);
    if (!source) {
      issues.push(`${translation.rel}: 找不到 translationOf 对应的原文（${translation.translationOf}）`);
      continue;
    }
    translation.source = source;
    const key = `${translation.translationOf}::${translation.locale}`;
    if (byKey.has(key)) {
      issues.push(`${translation.rel}: 与 ${byKey.get(key).rel} 重复翻译同一篇的 ${translation.locale}`);
    } else {
      byKey.set(key, translation);
    }
    translation.stale = hashSource(source) !== translation.sourceHash;
  }

  return { sources, translations, byPermalink, byKey, issues };
}

// ---------------------------------------------------------------------------
// Markdown 结构校验
// ---------------------------------------------------------------------------

function parseMarkdown(markdown) {
  return unified().use(remarkParse).use(remarkGfm).use(remarkMath).parse(markdown);
}

function walk(node, visit) {
  visit(node);
  for (const child of node.children ?? []) walk(child, visit);
}

/**
 * 收集不可翻译/不可改动的结构。
 * 文本节点不收集 —— 译文本来就该不同。
 */
function structure(markdown) {
  const shape = {
    code: [],
    inlineCode: [],
    math: [],
    inlineMath: [],
    links: [],
    images: [],
    definitions: [],
    headings: [],
    lists: [],
    tables: [],
    html: [],
    thematicBreaks: 0,
    blockquotes: 0,
  };

  for (const node of parseMarkdown(markdown).children ?? []) {
    walk(node, (current) => {
      switch (current.type) {
        case 'code':
          shape.code.push([current.lang ?? '', current.value ?? '']);
          break;
        case 'inlineCode':
          shape.inlineCode.push(current.value ?? '');
          break;
        case 'math':
          shape.math.push(current.value ?? '');
          break;
        case 'inlineMath':
          shape.inlineMath.push(current.value ?? '');
          break;
        case 'link':
          shape.links.push(current.url ?? '');
          break;
        case 'image':
          shape.images.push(current.url ?? '');
          break;
        case 'definition':
          shape.definitions.push(current.url ?? '');
          break;
        case 'heading':
          shape.headings.push(current.depth);
          break;
        case 'list':
          shape.lists.push(current.children?.length ?? 0);
          break;
        case 'table':
          shape.tables.push((current.children ?? []).map((row) => row.children?.length ?? 0));
          break;
        case 'html':
          shape.html.push(current.value ?? '');
          break;
        case 'thematicBreak':
          shape.thematicBreaks += 1;
          break;
        case 'blockquote':
          shape.blockquotes += 1;
          break;
        default:
          break;
      }
    });
  }

  return shape;
}

function validateStructure(source, translated) {
  const expected = structure(source);
  const actual = structure(translated);
  // 句子语序变了，行内代码 / 链接 / 公式出现的先后也会变；
  // 这些比较“集合是否相同”，不比较顺序。代码块、标题、列表、表格仍按顺序比。
  const unordered = new Set(['inlineCode', 'math', 'inlineMath', 'links', 'images', 'definitions']);

  if (actual.headings.includes(1)) {
    fail('译文出现一级标题：正文必须从二级标题开始');
  }

  for (const key of Object.keys(expected)) {
    // 行内代码已被占位符保护，原文里的片段一定还原回来了；
    // 译文额外把某个术语包成 inline code 是可接受的排版，不视为结构破坏。
    if (key === 'inlineCode') {
      const available = [...actual.inlineCode];
      for (const value of expected.inlineCode) {
        const index = available.indexOf(value);
        if (index === -1) fail(`结构校验失败：译文缺少行内代码 ${JSON.stringify(value)}`);
        available.splice(index, 1);
      }
      continue;
    }

    const equal = unordered.has(key)
      ? JSON.stringify([...expected[key]].map((v) => JSON.stringify(v)).sort()) ===
        JSON.stringify([...actual[key]].map((v) => JSON.stringify(v)).sort())
      : JSON.stringify(expected[key]) === JSON.stringify(actual[key]);
    if (equal) continue;

    if (key === 'code') {
      if (expected.code.length !== actual.code.length) {
        fail(`结构校验失败：代码块数量 ${expected.code.length} vs ${actual.code.length}`);
      }
      const index = expected.code.findIndex(
        (block, i) => JSON.stringify(block) !== JSON.stringify(actual.code[i]),
      );
      if (index >= 0) {
        fail(
          `结构校验失败：第 ${index + 1} 个代码块与原文不一致` +
            `（语言 ${expected.code[index][0] || '无'} vs ${actual.code[index][0] || '无'}）`,
        );
      }
    }

    if (Array.isArray(expected[key]) && Array.isArray(actual[key])) {
      if (expected[key].length !== actual[key].length) {
        fail(`结构校验失败：${key} 数量 ${expected[key].length} vs ${actual[key].length}`);
      }
    }

    fail(`结构校验失败：${key} 与原文不一致`);
  }
}

// ---------------------------------------------------------------------------
// 分块
// ---------------------------------------------------------------------------

function splitByHeading(body) {
  const lines = body.split('\n');
  const chunks = [];
  let current = [];
  let inFence = false;

  const flush = () => {
    const text = current.join('\n');
    if (text.trim()) chunks.push(text);
    current = [];
  };

  for (const line of lines) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    if (!inFence && /^##\s/.test(line)) flush();
    current.push(line);
  }
  flush();
  return chunks;
}

function splitLongChunk(chunk) {
  if (chunk.length <= MAX_CHUNK_CHARS) return [chunk];

  const lines = chunk.split('\n');
  const parts = [];
  let current = [];
  let inFence = false;
  let size = 0;

  const flush = () => {
    if (current.length > 0) {
      parts.push(current.join('\n'));
      current = [];
      size = 0;
    }
  };

  for (const line of lines) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    if (!inFence && line.trim() === '' && size >= MAX_CHUNK_CHARS) flush();
    current.push(line);
    size += line.length + 1;
  }
  flush();
  return parts;
}

/**
 * 把不可翻译的片段换成占位符再交给模型。
 *
 * 模型即使被要求“不要翻译代码”，仍可能改 Mermaid 图内的中文标签、行内代码或公式。
 * 占位符让它在物理上碰不到这些内容，还原后再做结构校验。
 * 链接只保护目标地址，链接文字仍然交给模型翻译。
 */
function protectChunk(markdown) {
  const replacements = [];
  let text = markdown;

  const protect = (pattern, label) => {
    text = text.replace(pattern, (match) => {
      const token = `[[[${label}_${replacements.length + 1}]]]`;
      replacements.push({ token, match });
      return token;
    });
  };

  protect(/```[\s\S]*?```/g, 'CODE_BLOCK');
  protect(/`[^`\n]+`/g, 'INLINE_CODE');
  // 先保护链接目标，避免 URL 里的 $ 被后面的公式规则误伤
  text = text.replace(/\]\(([^)\s]+)\)/g, (match, url) => {
    const token = `[[[LINK_TARGET_${replacements.length + 1}]]]`;
    replacements.push({ token, match: url });
    return `](${token})`;
  });
  protect(/\$\$[\s\S]*?\$\$/g, 'MATH_BLOCK');
  protect(/(?<!\$)\$[^$\n]+\$(?!\$)/g, 'MATH');

  return { text, replacements };
}

function restoreChunk(text, replacements) {
  let restored = text;
  for (const { token, match } of replacements) {
    if (!restored.includes(token)) {
      fail(`译文丢失占位符 ${token}`);
    }
    restored = restored.split(token).join(match);
  }
  return restored;
}

/** 模型偶尔会把提示词里的上下文（标题、指令、source 标签）抄进译文 */
function cleanPromptLeak(text) {
  return text
    .replace(/^\s*Article title:.*(?:\n|$)/gm, '')
    .replace(/^\s*Translate (?:this|the) section:.*(?:\n|$)/gm, '')
    .replace(/<\/?source>\s*/g, '')
    .trim();
}

function assertNoPromptLeak(text) {
  if (
    /^\s*Article title:/m.test(text) ||
    /^\s*Translate (this|the) section:/m.test(text) ||
    text.includes('<source>') ||
    text.includes('</source>')
  ) {
    fail('译文包含提示词内容（Article title / Translate this section / source 标签）');
  }
}

// ---------------------------------------------------------------------------
// 模型调用
// ---------------------------------------------------------------------------

function apiConfig() {
  const key = process.env.TRANSLATE_API_KEY;
  if (!key) {
    fail(
      '缺少 TRANSLATE_API_KEY。先写入 .env.local 或临时 export；--dry-run / --check 不需要 key。',
    );
  }
  return {
    key,
    baseUrl: (process.env.TRANSLATE_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, ''),
    model: process.env.TRANSLATE_MODEL ?? DEFAULT_MODEL,
  };
}

async function callModel(messages, config, maxTokens = 8192) {
  const url = `${config.baseUrl}/chat/completions`;
  let lastError;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.key}`,
        },
        body: JSON.stringify({
          model: config.model,
          messages,
          temperature: 0.2,
          max_tokens: maxTokens,
          stream: false,
        }),
        signal: AbortSignal.timeout(180_000),
      });

      if (!response.ok) {
        const detail = (await response.text()).slice(0, 500);
        const error = new Error(`翻译接口 ${response.status}: ${detail}`);
        error.retryable = response.status === 429 || response.status >= 500;
        throw error;
      }

      const payload = await response.json();
      const content = payload?.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || !content.trim()) {
        throw new Error('翻译接口返回空内容');
      }
      return content.trim();
    } catch (error) {
      lastError = error;
      if (attempt === 3 || error.retryable === false) break;
      await sleep(1000 * attempt);
    }
  }

  throw lastError;
}

function cleanOutput(raw) {
  let text = raw.trim();
  const outer = text.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```\s*$/);
  if (outer) text = outer[1].trim();
  return text;
}

function parseJsonObject(raw) {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end <= start) fail('模型没有返回 JSON 对象');
  return JSON.parse(raw.slice(start, end + 1));
}

async function translateTitleAndDescription(source, locale, config) {
  const language = LANGUAGE_NAMES[locale];
  const system = [
    `Translate the title and description of a technical blog post from Simplified Chinese to ${language}.`,
    'Return strict JSON only, with exactly two string fields: "title" and "description".',
    'Do not add explanations, markdown fences, or extra fields.',
  ].join(' ');

  const user = `Title:\n${source.title}\n\nDescription:\n${source.description}`;
  let lastError;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const raw = await callModel(
      [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      config,
      2048,
    );
    try {
      const parsed = parseJsonObject(raw);
      if (typeof parsed.title !== 'string' || typeof parsed.description !== 'string') {
        throw new Error('title / description 必须是字符串');
      }
      const title = String(parsed.title ?? '').trim();
      const description = String(parsed.description ?? '').trim();
      if (!title || !description) throw new Error('title 或 description 为空');
      return { title, description };
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(`标题/摘要翻译失败：${lastError?.message ?? '未知错误'}`);
}

async function translateChunk(chunk, locale, config) {
  const language = LANGUAGE_NAMES[locale];
  const { text: sourceText, replacements } = protectChunk(chunk);
  const placeholderNote =
    replacements.length > 0
      ? `The source contains ${replacements.length} protected placeholders such as [[[CODE_BLOCK_1]]]. ` +
        'Keep every placeholder exactly as written: do not translate, remove, duplicate, or reformat it.'
      : '';
  const system = [
    `You are a precise technical translator. Translate the user's Simplified Chinese Markdown section into ${language}.`,
    'Preserve Markdown syntax exactly. Do not translate or alter fenced code blocks, inline code, URLs, HTML tags or attributes, or math.',
    'Keep heading levels, list structure, table columns, and link/image targets unchanged.',
    'Translate prose: headings, paragraphs, list text, table text, link text, and image alt text.',
    'Do not add or remove sections. Output only the translated Markdown, without wrapping it in a code fence.',
    'Never include any prompt text, XML tags, or meta instructions in the output.',
    placeholderNote,
  ].join(' ');

  const user =
    `Translate the Markdown between <source> and </source> into ${language}. ` +
    'Output only the translated Markdown; do not repeat these tags or this instruction.\n\n' +
    `<source>\n${sourceText}\n</source>`;

  const protectedOutput = cleanOutput(
    await callModel(
      [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      config,
      8192,
    ),
  );
  try {
    const translated = cleanPromptLeak(restoreChunk(protectedOutput, replacements));
    assertNoPromptLeak(translated);
    validateStructure(chunk, translated);
    return translated;
  } catch (error) {
    const repairedProtected = cleanOutput(
      await callModel(
        [
          { role: 'system', content: system },
          {
            role: 'user',
            content:
              `Source section:\n\n${sourceText}\n\n` +
              `Previous translation:\n\n${protectedOutput}\n\n` +
              `Structural validation failed: ${error.message}\n\n` +
              'Translate the source again. Keep every code block, inline code, URL, math expression, ' +
              'heading, list and table exactly as in the source. Keep every [[[...]]] placeholder ' +
              'exactly as written. Do not include any prompt text, <source> tags, or meta instructions. ' +
              'Output only Markdown.',
          },
        ],
        config,
        8192,
      ),
    );
    const repaired = cleanPromptLeak(restoreChunk(repairedProtected, replacements));
    assertNoPromptLeak(repaired);
    validateStructure(chunk, repaired);
    return repaired;
  }
}

async function translateBody(body, locale, config) {
  const chunks = splitByHeading(body).flatMap(splitLongChunk);
  const translatedChunks = [];

  for (const chunk of chunks) {
    translatedChunks.push(await translateChunk(chunk, locale, config));
  }

  const translated = translatedChunks.join('\n\n');
  // 分块边界可能掩盖跨块结构问题，整体再校验一次
  validateStructure(body, translated);
  return translated;
}

// ---------------------------------------------------------------------------
// 生成 / 检查
// ---------------------------------------------------------------------------

function targetPath(source, locale, existing) {
  if (existing) return existing.filePath;
  const base = basename(source.filePath, '.md');
  return join(dirname(source.filePath), `${base}.${locale}.md`);
}

async function writeTranslation(source, locale, meta, body, config, existing) {
  const data = {
    translationOf: source.permalink,
    locale,
    sourceHash: hashSource(source),
    engine: config.model,
    translatedAt: todayInShanghai(),
    reviewed: false,
    title: meta.title,
    description: meta.description,
  };
  const file = matter.stringify(`${body.trimEnd()}\n`, data);
  await writeFile(targetPath(source, locale, existing), file, 'utf8');
}

function selectSources(sources, slugs) {
  if (slugs.length === 0) return sources;
  const normalized = new Set(slugs.map((slug) => slug.replace(/^\/+|\/+$/g, '')));
  return sources.filter(
    (source) =>
      normalized.has(source.slug) ||
      slugs.includes(source.permalink) ||
      normalized.has(source.rel.replace(/\.md$/, '')),
  );
}

async function runCheck(opts) {
  const { sources, translations, byKey, issues } = await loadCorpus();
  const selected = selectSources(sources, opts.slugs);
  const problems = [...issues];

  for (const source of selected) {
    for (const locale of opts.locales) {
      const translation = byKey.get(`${source.permalink}::${locale}`);
      if (!translation) {
        problems.push(`${source.rel}: 缺少 ${locale} 译文`);
        continue;
      }
      if (translation.stale) {
        problems.push(`${translation.rel}: 原文已更新，译文过期`);
        continue;
      }
      if (translation.reviewed) continue;
      try {
        validateStructure(source.body, translation.body);
      } catch (error) {
        problems.push(`${translation.rel}: ${error.message}`);
      }
    }
  }

  console.log(
    `[translate] 检查 ${selected.length} 篇原文 × ${opts.locales.length} 种语言；` +
      `现有译文 ${translations.length} 份`,
  );

  if (problems.length > 0) {
    for (const problem of problems) console.error(`  ✗ ${problem}`);
    console.error(`\n[translate] 共 ${problems.length} 个问题`);
    process.exitCode = 1;
    return;
  }

  console.log('[translate] 全部通过');
}

async function runGenerate(opts) {
  const { sources, byKey, issues } = await loadCorpus();
  if (issues.length > 0) {
    for (const issue of issues) console.error(`  ✗ ${issue}`);
    fail('原文/译文目录存在结构问题，先修复再生成');
  }

  const selected = selectSources(sources, opts.slugs);
  if (selected.length === 0) fail('没有匹配的文章');

  const config = opts.dryRun ? undefined : apiConfig();
  const failures = [];
  let written = 0;
  let skipped = 0;

  for (const source of selected) {
    for (const locale of opts.locales) {
      const existing = byKey.get(`${source.permalink}::${locale}`);
      const upToDate = existing && existing.sourceHash === hashSource(source);

      if (existing && !opts.force) {
        if (upToDate) {
          skipped += 1;
          continue;
        }
        if (existing.reviewed) {
          console.log(`[translate] 跳过 reviewed 译文：${existing.rel}（用 --force 才覆盖）`);
          skipped += 1;
          continue;
        }
        if (opts.missing) {
          skipped += 1;
          continue;
        }
      }

      const action = existing ? '更新' : '新建';
      const destination = targetPath(source, locale, existing);

      if (opts.dryRun) {
        console.log(`[dry-run] ${action} ${locale}: ${source.rel} → ${destination}`);
        continue;
      }

      try {
        const meta = await translateTitleAndDescription(source, locale, config);
        const body = await translateBody(source.body, locale, config);
        await writeTranslation(source, locale, meta, body, config, existing);
        written += 1;
        console.log(`[translate] ${action} ${locale}: ${source.rel}`);
      } catch (error) {
        failures.push(`${source.rel} [${locale}]: ${error.message}`);
      }
    }
  }

  if (opts.dryRun) {
    console.log('[dry-run] 未写文件，也未调用翻译接口');
    return;
  }

  console.log(`[translate] 写入 ${written} 份，跳过 ${skipped} 份`);
  if (failures.length > 0) {
    for (const failure of failures) console.error(`  ✗ ${failure}`);
    fail(`${failures.length} 份译文生成失败`);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    return;
  }

  await loadDotEnv();

  if (opts.check) {
    await runCheck(opts);
    return;
  }

  await runGenerate(opts);
}

main().catch((error) => {
  console.error(`[translate] ${error.message}`);
  process.exitCode = 1;
});
