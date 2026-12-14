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
import {
  applyUnits,
  codeBlockStats,
  extractUnits,
  hasCJK,
  replaceCodeFenceBody,
  shouldTranslateUnit,
  validateCodeBlock,
} from './lib/code-i18n.mjs';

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
const CODE_MODES = ['none', 'comments', 'human', 'all'];
const CODE_MODE_RANK = { none: 0, comments: 1, human: 2, all: 3 };
const CODE_BATCH_UNITS = 24;
const CODE_BATCH_CHARS = 4000;
const PERMALINK_PATTERN = /^\/[^\s]*\/$/;
const SOURCE_HASH_PATTERN = /^[a-f0-9]{64}$/;
const TRANSLATED_AT_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const FENCE = /```[\s\S]*?```/g;

const USAGE = `用法：
  node scripts/translate.mjs [--locale en|zh-TW] [--slug <permalink|slug>] [--missing] [--force] [--retranslate] [--dry-run] [--code-mode none|comments|human|all]
  npm run i18n:check

  --locale     目标语言，可重复；默认 en 与 zh-TW
  --slug       只处理指定文章，可重复；接受 permalink 或 slug
  --missing     只补缺失，不更新过期译文
  --force       覆盖 reviewed 译文；已是最新的普通译文仍会跳过
  --retranslate 重新翻译选中的全部译文（含已是最新的），与 --missing 互斥
  --dry-run    只打印计划，不联网、不写文件
  --check      只检查覆盖率与过期，不联网
  --code-mode  代码块翻译范围：none / comments / human / all（默认 human）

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
    retranslate: false,
    dryRun: false,
    check: false,
    help: false,
    codeMode: 'human',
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
    } else if (arg === '--retranslate') {
      opts.retranslate = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--check') {
      opts.check = true;
    } else if (arg === '--code-mode' || arg.startsWith('--code-mode=')) {
      const { value, next } = readValue(argv, i, arg, '--code-mode');
      opts.codeMode = value;
      i = next;
    } else {
      fail(`未知参数：${arg}\n\n${USAGE}`);
    }
  }

  if (opts.help) return opts;
  if (opts.locales.length === 0) opts.locales = [...LOCALES];
  for (const locale of opts.locales) {
    if (!LOCALES.includes(locale)) fail(`不支持的目标语言：${locale}`);
  }
  if (!CODE_MODES.includes(opts.codeMode)) {
    fail(`不支持的代码翻译模式：${opts.codeMode}（可选 ${CODE_MODES.join(' / ')}）`);
  }
  if (opts.retranslate && opts.missing) {
    fail('--retranslate 与 --missing 不能同时使用');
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
  if (data.codeMode !== undefined && !CODE_MODES.includes(String(data.codeMode))) {
    issues.push(`${at}: codeMode 必须是 ${CODE_MODES.join(' / ')}`);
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
        codeMode: data.codeMode === undefined ? 'none' : String(data.codeMode),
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

function validateStructure(source, translated, options = {}) {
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

    if (key === 'code') {
      if (expected.code.length !== actual.code.length) {
        fail(`结构校验失败：代码块数量 ${expected.code.length} vs ${actual.code.length}`);
      }
      for (let i = 0; i < expected.code.length; i += 1) {
        const [sourceLang, sourceValue] = expected.code[i];
        const [translatedLang, translatedValue] = actual.code[i];
        if (sourceLang !== translatedLang) {
          fail(`结构校验失败：第 ${i + 1} 个代码块语言变化（${sourceLang || '无'} → ${translatedLang || '无'}）`);
        }
        if (!options.codeMode || options.codeMode === 'none') {
          if (sourceValue !== translatedValue) {
            fail(`结构校验失败：第 ${i + 1} 个代码块与原文不一致`);
          }
          continue;
        }
        const check = validateCodeBlock(sourceLang, sourceValue, translatedValue);
        if (!check.ok) {
          fail(`结构校验失败：第 ${i + 1} 个代码块${check.reason ? `（${check.reason}）` : ''}`);
        }
      }
      continue;
    }

    const equal = unordered.has(key)
      ? JSON.stringify([...expected[key]].map((v) => JSON.stringify(v)).sort()) ===
        JSON.stringify([...actual[key]].map((v) => JSON.stringify(v)).sort())
      : JSON.stringify(expected[key]) === JSON.stringify(actual[key]);
    if (equal) continue;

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

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function restoreChunk(text, replacements, options = {}) {
  const allowMissing = options.allowMissing === true;
  let restored = text;
  const missing = [];
  for (const { token, match } of replacements) {
    if (!restored.includes(token)) {
      // 模型偶尔会把 [[[INLINE_CODE_1]]] 改写成 [[INLINE_CODE_1]] 或去掉括号
      const bare = token.slice(3, -3);
      const variant = new RegExp(`\\[?\\[?\\[?${escapeRegExp(bare)}\\]?\\]?\\]?`);
      if (variant.test(restored)) {
        restored = restored.replace(new RegExp(variant.source, 'g'), () => match);
        continue;
      }
      missing.push({ token, match });
      continue;
    }
    restored = restored.split(token).join(match);
  }
  if (missing.length > 0) {
    if (allowMissing) return { restored, missing };
    const error = new Error(`译文丢失占位符 ${missing.map((item) => item.token).join('、')}`);
    error.missing = missing;
    throw error;
  }
  return allowMissing ? { restored, missing: [] } : restored;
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
    let repairedProtected;
    try {
      repairedProtected = cleanOutput(
        await callModel(
          [
            { role: 'system', content: system },
            {
              role: 'user',
              content:
                `Source section:\n\n${sourceText}\n\n` +
                `Previous translation:\n\n${protectedOutput}\n\n` +
                `Structural validation failed: ${error.message}\n\n` +
                ((error.missing ?? []).length > 0
                  ? `Missing protected placeholders: ${error.missing
                      .map((item) => `${item.token} (original: ${String(item.match).slice(0, 120)})`)
                      .join('; ')}. Reinsert each one exactly where it belongs. `
                  : '') +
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
    } catch (repairError) {
      // 兜底：把仍缺失的片段补在段末，避免整篇译文因一个占位符丢失而作废。
      const sourceOutput = repairedProtected ?? protectedOutput;
      const { restored, missing } = restoreChunk(sourceOutput, replacements, { allowMissing: true });
      if (missing.length === 0) throw repairError;
      const recovered = `${cleanPromptLeak(restored)}\n\n${missing.map((item) => item.match).join('\n\n')}`;
      assertNoPromptLeak(recovered);
      validateStructure(chunk, recovered);
      console.warn(
        `[translate] 补回丢失的占位符：${missing.map((item) => item.token).join('、')}（放在段末）`,
      );
      return recovered;
    }
  }
}


// ---------------------------------------------------------------------------
// 代码块内的人类可读文本
// ---------------------------------------------------------------------------

/** 取 Markdown 里的全部 fenced code block，带源码偏移 */
function codeBlocksOf(markdown) {
  const blocks = [];
  const tree = parseMarkdown(markdown);
  walk(tree, (node) => {
    if (node.type !== 'code' || !node.position) return;
    blocks.push({
      lang: node.lang ?? '',
      value: node.value ?? '',
      start: node.position.start.offset,
      end: node.position.end.offset,
    });
  });
  return blocks;
}

/** 单元前后一行作为模型上下文，截断到 240 字符 */
function unitContext(code, unit) {
  const lineStart = code.lastIndexOf('\n', Math.max(0, unit.start - 1)) + 1;
  const next = code.indexOf('\n', unit.end);
  const lineEnd = next === -1 ? code.length : next;
  const from = Math.max(lineStart, unit.start - 120);
  const to = Math.min(lineEnd, unit.end + 120);
  return code.slice(from, to).replace(/\s+/g, ' ').trim().slice(0, 240);
}

function codeUnitsPayload(language, family, items, code) {
  return JSON.stringify({
    language: language || family,
    units: items.map(({ index, unit }) => ({
      id: index,
      kind: unit.kind,
      context: unitContext(code, unit),
      text: unit.text,
    })),
  });
}

async function translateCodeUnitBatch(items, code, language, family, locale, config) {
  const target = LANGUAGE_NAMES[locale];
  const plain = family === 'plain';
  const system = [
    `You are a precise technical translator. Translate only the listed human-readable units from Simplified Chinese to ${target}.`,
    `The units come from a ${language || family} code block.`,
    plain
      ? 'These are plain-text/diagram lines: translate the prose but preserve every ASCII token, command, URL, arrow, tree glyph, indentation and line break.'
      : 'Translate comments, human-facing strings or diagram labels only; never translate identifiers, keywords, paths, URLs, commands, flags, error codes or placeholders.',
    family === 'sql'
      ? 'For units with kind "identifier", output a lowercase snake_case SQL identifier without spaces. For Chinese personal names inside SQL string values, use pinyin (for example Li Si).'
      : '',
    'Preserve escape sequences, quotes, brackets, inline code, format placeholders (%s, {0}, ${...}, Python f-string braces) and Javadoc tags (@param, @return, {@link}) exactly. Do not add or remove lines for single-line units.',
    'Return strict JSON only, with exactly one field: {"translations": ["...", ...]}.',
    'The translations array must have the same length and order as the input units. Do not add explanations or fences.',
  ].join(' ');
  const user =
    `Translate the units below into ${target}. Return only the JSON object.\n\n` +
    codeUnitsPayload(language, family, items, code);

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const raw = await callModel(
      [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      config,
      Math.min(8192, 512 + items.reduce((n, item) => n + item.unit.text.length * 2, 0)),
    );
    try {
      const parsed = parseJsonObject(raw);
      const translations = parsed.translations;
      if (!Array.isArray(translations) || translations.length !== items.length) {
        throw new Error(`translations 长度必须是 ${items.length}`);
      }
      return translations.map((text) => {
        if (typeof text !== 'string') throw new Error('translations 必须是字符串数组');
        return text;
      });
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
  return [];
}

async function translateCodeUnits(items, code, language, family, locale, config, cache) {
  const translations = new Map();
  const pending = [];
  for (const item of items) {
    const key = `${locale}\u0000${family}\u0000${item.unit.kind}\u0000${item.unit.text}`;
    const cached = cache.get(key);
    if (cached !== undefined) translations.set(item.index, cached);
    else pending.push(item);
  }

  let offset = 0;
  while (offset < pending.length) {
    const batch = [];
    let chars = 0;
    while (
      offset < pending.length &&
      batch.length < CODE_BATCH_UNITS &&
      (batch.length === 0 || chars + pending[offset].unit.text.length <= CODE_BATCH_CHARS)
    ) {
      const item = pending[offset];
      batch.push(item);
      chars += item.unit.text.length;
      offset += 1;
    }
    const results = await translateCodeUnitBatch(batch, code, language, family, locale, config);
    for (let i = 0; i < batch.length; i += 1) {
      translations.set(batch[i].index, results[i]);
      cache.set(`${locale}\u0000${family}\u0000${batch[i].unit.kind}\u0000${batch[i].unit.text}`, results[i]);
    }
  }
  return translations;
}

function sanitizeUnitTranslation(unit, text) {
  if (typeof text !== 'string') return '';
  if (!unit.multiline) return text.replace(/\s*\r?\n+\s*/g, ' ').trim();
  return text;
}

async function translateCodeBlock(lang, code, locale, config, mode, unitCache) {
  const { family, units } = extractUnits(lang, code);
  if (!family) return { code, changed: false, error: '未知语言' };

  const candidates = units
    .map((unit, index) => ({ unit, index }))
    .filter(({ unit }) => shouldTranslateUnit(unit, family, mode));

  if (candidates.length === 0) return { code, changed: false };

  let lastError;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const translated = await translateCodeUnits(
        candidates,
        code,
        lang,
        family,
        locale,
        config,
        unitCache,
      );

      // 逐单元试替换：一个标签/一行图文的校验失败不应拖累整个代码块。
      const safe = new Map();
      const warnings = [];
      for (const { unit, index } of candidates) {
        const text = sanitizeUnitTranslation(unit, translated.get(index));
        if (!text.trim()) {
          warnings.push(`单元 ${index + 1} 译文为空，保留原文`);
          continue;
        }
        const trial = new Map(safe);
        trial.set(index, text);
        const check = validateCodeBlock(lang, code, applyUnits(code, units, trial));
        if (!check.ok) {
          warnings.push(`单元 ${index + 1} 保留原文：${check.reason ?? '校验失败'}`);
          continue;
        }
        safe.set(index, text);
      }

      if (safe.size === 0) {
        return { code, changed: false, warnings };
      }
      const next = applyUnits(code, units, safe);
      const check = validateCodeBlock(lang, code, next);
      if (!check.ok) throw new Error(check.reason ?? '代码骨架校验失败');
      return { code: next, changed: true, warnings };
    } catch (error) {
      lastError = error;
    }
  }
  return { code, changed: false, error: lastError?.message ?? '翻译失败' };
}

/** 只统计，不联网；供 dry-run 使用 */
function codeStats(markdown, mode) {
  const blocks = codeBlocksOf(markdown);
  let units = 0;
  let translatable = 0;
  for (const block of blocks) {
    const stats = codeBlockStats(block.lang, block.value, mode);
    units += stats.units;
    translatable += stats.translatable;
  }
  return { blocks: blocks.length, units, translatable };
}


async function translateCodeBlocks(sourceBody, translatedBody, locale, config, mode) {
  if (mode === 'none') return { body: translatedBody, warnings: [] };

  const sourceBlocks = codeBlocksOf(sourceBody);
  const targetBlocks = codeBlocksOf(translatedBody);
  if (sourceBlocks.length !== targetBlocks.length) {
    fail(`代码块数量在散文翻译后变化：${sourceBlocks.length} → ${targetBlocks.length}`);
  }

  const unitCache = new Map();
  const replacements = [];
  const warnings = [];

  for (let i = 0; i < sourceBlocks.length; i += 1) {
    const source = sourceBlocks[i];
    const target = targetBlocks[i];
    if (source.lang !== target.lang || source.value !== target.value) {
      warnings.push(`第 ${i + 1} 个代码块在散文翻译阶段已变化，跳过`);
      continue;
    }
    if (!hasCJK(source.value)) continue;

    const result = await translateCodeBlock(
      source.lang,
      source.value,
      locale,
      config,
      mode,
      unitCache,
    );
    for (const warning of result.warnings ?? []) {
      warnings.push(`第 ${i + 1} 个代码块${warning}`);
    }
    if (result.error) {
      warnings.push(`第 ${i + 1} 个代码块保留原文：${result.error}`);
      continue;
    }
    if (!result.changed) continue;

    const raw = translatedBody.slice(target.start, target.end);
    const lineStart = translatedBody.lastIndexOf('\n', Math.max(0, target.start - 1)) + 1;
    const fencePrefix = translatedBody.slice(lineStart, target.start);
    const replacement = replaceCodeFenceBody(raw, result.code, fencePrefix);
    if (!replacement) {
      warnings.push(`第 ${i + 1} 个代码块无法定位围栏边界，保留原文`);
      continue;
    }
    replacements.push({ start: target.start, end: target.end, text: replacement });
  }

  let body = translatedBody;
  for (const replacement of replacements.sort((a, b) => b.start - a.start)) {
    body = body.slice(0, replacement.start) + replacement.text + body.slice(replacement.end);
  }

  validateStructure(sourceBody, body, { codeMode: mode });
  return { body, warnings };
}

async function translateBody(body, locale, config, codeMode = 'human') {
  const chunks = splitByHeading(body).flatMap(splitLongChunk);
  const translatedChunks = [];

  for (const chunk of chunks) {
    translatedChunks.push(await translateChunk(chunk, locale, config));
  }

  const translated = translatedChunks.join('\n\n');
  // 分块边界可能掩盖跨块结构问题，整体再校验一次（此时代码块仍与原文一致）
  validateStructure(body, translated);
  if (codeMode === 'none') return translated;

  const { body: withCode, warnings } = await translateCodeBlocks(
    body,
    translated,
    locale,
    config,
    codeMode,
  );
  for (const warning of warnings) console.warn(`[translate] ${warning}`);
  validateStructure(body, withCode, { codeMode });
  return withCode;
}


// ---------------------------------------------------------------------------
// 生成 / 检查
// ---------------------------------------------------------------------------

function targetPath(source, locale, existing) {
  if (existing) return existing.filePath;
  const base = basename(source.filePath, '.md');
  return join(dirname(source.filePath), `${base}.${locale}.md`);
}

async function writeTranslation(source, locale, meta, body, config, existing, codeMode = 'none') {
  const data = {
    translationOf: source.permalink,
    locale,
    sourceHash: hashSource(source),
    engine: config.model,
    translatedAt: todayInShanghai(),
    reviewed: false,
    codeMode,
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
      if (translation.locale !== 'zh-TW' && translation.codeMode !== 'none') {
        const remaining = codeBlocksOf(translation.body).filter((block) => hasCJK(block.value));
        if (remaining.length > 0) {
          problems.push(`${translation.rel}: ${remaining.length} 个代码块仍含中文（codeMode ${translation.codeMode}）`);
        }
      }
      if (translation.reviewed) continue;
      try {
        validateStructure(source.body, translation.body, { codeMode: translation.codeMode });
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

function codeModeCovers(existing, requested) {
  return (CODE_MODE_RANK[existing] ?? 0) >= (CODE_MODE_RANK[requested] ?? 0);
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
      const codeModeMismatch = existing && !codeModeCovers(existing.codeMode, opts.codeMode);

      if (existing && !opts.retranslate) {
        if (upToDate && codeModeMismatch) {
          console.log(
            `[translate] 跳过 ${existing.rel}：代码范围 ${existing.codeMode} → ${opts.codeMode} 需要 --retranslate`,
          );
          skipped += 1;
          continue;
        }
        if (upToDate && !(existing.reviewed && opts.force)) {
          if (opts.force) {
            console.log(`[translate] 跳过已是最新的译文：${existing.rel}（用 --retranslate 才重翻）`);
          }
          skipped += 1;
          continue;
        }
        if (existing.reviewed && !opts.force) {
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
        const stats = codeStats(source.body, opts.codeMode);
        console.log(
          `[dry-run] ${action} ${locale}: ${source.rel} → ${destination}` +
            `（代码块 ${stats.blocks}，可译单元 ${stats.translatable}/${stats.units}）`,
        );
        continue;
      }

      try {
        const meta = await translateTitleAndDescription(source, locale, config);
        const body = await translateBody(source.body, locale, config, opts.codeMode);
        await writeTranslation(source, locale, meta, body, config, existing, opts.codeMode);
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
