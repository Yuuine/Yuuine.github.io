import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import matter from 'gray-matter';
import { readingTime } from './markdown';
import { sourceHash } from './source-hash.mjs';
import { isTranslatedLocale, PREFIXED_LOCALES, type TranslatedLocale } from './i18n';

const CONTENT_DIR = join(process.cwd(), 'src/content/articles');

/** 原文必填字段。漏掉任何一个都直接让构建失败，而不是生成一个残缺页面 */
const REQUIRED_FIELDS = ['title', 'date', 'description', 'categories', 'tags', 'permalink'] as const;

/** 译文 front-matter 的必填字段。译文不重复写日期、分类、标签，那些继承原文 */
const REQUIRED_TRANSLATION_FIELDS = [
  'translationOf',
  'locale',
  'title',
  'description',
  'sourceHash',
] as const;

/** 译文不允许出现这些字段 —— 它们只能来自原文，重复写会制造两份真相 */
const FORBIDDEN_TRANSLATION_FIELDS = ['permalink', 'date', 'categories', 'tags'] as const;

/**
 * 分类的展示次序：从 AI 到基础设施。
 *
 * 不按篇数排 —— 现在的分类都在 1～3 篇，按篇数排会让左栏在发一篇新文章后整组跳位。
 * 新增分类要加进这里，漏掉的排在末尾（按名称）。
 */
const CATEGORY_ORDER = ['ai', 'mcp', 'rag', 'java', 'juc', 'sql', 'devops', 'distributed'];

/** permalink 必须形如 /ai/mcp/example/ */
const PERMALINK_PATTERN = /^\/[^\s]*\/$/;

/** 译文记录的原文指纹，64 位小写 SHA-256 */
const SOURCE_HASH_PATTERN = /^[a-f0-9]{64}$/;

/** 译文生成日期，与站内其它日期字段一样只取日期部分 */
const TRANSLATED_AT_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** 围栏代码块。里面的 `# 注释` 不是标题，扫标题前先剥掉 */
const FENCE = /```[\s\S]*?```/g;

export interface ArticleMeta {
  /** URL 路径，如 /ai/mcp/introduceMCP/ */
  permalink: string;
  /** 去掉首尾斜杠的 slug，供动态路由使用 */
  slug: string;
  title: string;
  date: string;
  /**
   * 最后更新日期。front-matter 里可选的 `updated`，缺省回落到发布日期 ——
   * 两者相等就说明这篇自发布起没改过，不用为了显示它去编一个日期。
   */
  updated: string;
  description: string;
  categories: string[];
  tags: string[];
  math: boolean;
  minutes: number;
}

/** 一篇译文。title/description/body 是译文，其余字段由脚本或人工校对维护 */
export interface ArticleTranslation {
  locale: TranslatedLocale;
  title: string;
  description: string;
  body: string;
  minutes: number;
  /** 译文生成时原文的指纹；与当前原文不一致即视为过期 */
  sourceHash: string;
  engine?: string;
  translatedAt?: string;
  /** 人工校对过就置 true，页面会撤掉机翻横幅 */
  reviewed: boolean;
  /** 加载期计算：当前原文是否已经变化 */
  stale: boolean;
}

export interface Article extends ArticleMeta {
  body: string;
  translations: Partial<Record<TranslatedLocale, ArticleTranslation>>;
}

function toArray(value: unknown): string[] {
  return (Array.isArray(value) ? value : [value])
    .filter((v) => v !== undefined && v !== null && v !== '')
    .map((v) => String(v).trim());
}

/** gray-matter 可能把 `YYYY-MM-DD` 解析成 Date，统一收回日期字符串 */
function toDateString(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

/** 原文日期可能被 YAML 解析成 Date；保留完整 ISO，便于 publishedTime / sitemap 使用 */
function toIsoString(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

/**
 * 校验原文 front-matter 与正文。
 *
 * 内容写错时在构建期失败，而不是渲染出标题为 "undefined" 的页面。
 */
function validate(fileName: string, data: Record<string, unknown>, body: string): void {
  const problems: string[] = [];

  for (const field of REQUIRED_FIELDS) {
    const value = data[field];
    if (value === undefined || value === null || value === '') {
      problems.push(`缺少必填字段 \`${field}\``);
    }
  }

  if (data.permalink !== undefined && !PERMALINK_PATTERN.test(String(data.permalink))) {
    problems.push(`\`permalink\` 必须以 / 开头和结尾，当前是 "${data.permalink}"`);
  }

  // 标题的唯一来源是 front-matter：页面把 title 渲染成 h1，正文再写一个就重复一遍
  if (/^#\s/m.test(body.replace(FENCE, ''))) {
    problems.push('正文里不要写 `# 标题` —— 标题由 front-matter 的 `title` 提供，正文从 `##` 开始');
  }

  // 小写归一化：大小写不一致会让分类筛选对不上
  for (const field of ['categories', 'tags'] as const) {
    const values = toArray(data[field]);
    const bad = values.filter((v) => v !== v.toLowerCase());
    if (bad.length > 0) {
      problems.push(`\`${field}\` 必须全小写，当前有：[${bad.join(', ')}]`);
    }
  }

  if (problems.length > 0) {
    throw new Error(
      `文章 front-matter 校验失败：src/content/articles/${fileName}\n` +
        problems.map((p) => `  - ${p}`).join('\n'),
    );
  }
}

/**
 * 校验译文 front-matter。
 *
 * 译文只负责「译文本身」；permalink、日期、分类、标签都继承原文。
 * 文件名后缀由调用方先行校验，这里只确认 front-matter 里的 locale 与它一致。
 */
function validateTranslation(
  fileName: string,
  locale: TranslatedLocale,
  data: Record<string, unknown>,
  body: string,
): void {
  const problems: string[] = [];

  for (const field of REQUIRED_TRANSLATION_FIELDS) {
    const value = data[field];
    if (value === undefined || value === null || value === '') {
      problems.push(`缺少必填字段 \`${field}\``);
    }
  }

  if (data.locale !== undefined && String(data.locale) !== locale) {
    problems.push(`\`locale\` 必须是 "${locale}"，与文件名后缀一致`);
  }

  if (data.translationOf !== undefined && !PERMALINK_PATTERN.test(String(data.translationOf))) {
    problems.push(
      `\`translationOf\` 必须是原文 permalink（以 / 开头和结尾），当前是 "${data.translationOf}"`,
    );
  }

  for (const field of FORBIDDEN_TRANSLATION_FIELDS) {
    if (data[field] !== undefined) {
      problems.push(`译文不应写 \`${field}\` —— 它继承自原文`);
    }
  }

  if (data.sourceHash !== undefined && !SOURCE_HASH_PATTERN.test(String(data.sourceHash))) {
    problems.push('`sourceHash` 必须是 64 位小写十六进制');
  }

  if (data.reviewed !== undefined && typeof data.reviewed !== 'boolean') {
    problems.push('`reviewed` 必须是布尔值');
  }

  if (data.translatedAt !== undefined && !TRANSLATED_AT_PATTERN.test(toDateString(data.translatedAt))) {
    problems.push('`translatedAt` 必须是 YYYY-MM-DD');
  }

  if (data.engine !== undefined && typeof data.engine !== 'string') {
    problems.push('`engine` 必须是字符串');
  }

  if (!body.trim()) {
    problems.push('译文正文不能为空');
  }

  if (/^#\s/m.test(body.replace(FENCE, ''))) {
    problems.push('译文正文不要写 `# 标题` —— 标题由 front-matter 的 `title` 提供，正文从 `##` 开始');
  }

  if (problems.length > 0) {
    throw new Error(
      `译文 front-matter 校验失败：src/content/articles/${fileName}\n` +
        problems.map((p) => `  - ${p}`).join('\n'),
    );
  }
}

function toMeta(data: Record<string, unknown>, body: string): ArticleMeta {
  const permalink = String(data.permalink);
  return {
    permalink,
    slug: permalink.replace(/^\/+|\/+$/g, ''),
    title: String(data.title),
    date: toIsoString(data.date),
    updated: toIsoString(data.updated ?? data.date),
    description: String(data.description ?? ''),
    categories: toArray(data.categories).map((c) => c.toLowerCase()),
    tags: toArray(data.tags).map((t) => t.toLowerCase()),
    math: Boolean(data.math),
    minutes: readingTime(body),
  };
}

/** 译文在挂到原文之前的中间形态：正文与源指纹都还没合并成 ArticleTranslation */
interface LoadedTranslation {
  fileName: string;
  locale: TranslatedLocale;
  translationOf: string;
  title: string;
  description: string;
  body: string;
  sourceHash: string;
  engine?: string;
  translatedAt?: string;
  reviewed: boolean;
}

let cache: Article[] | null = null;

/**
 * 递归收集内容目录下的 Markdown，返回相对 CONTENT_DIR 的路径（统一用 `/`）。
 *
 * 文章按主题放在子目录里（ai/mcp、java/juc…），目录只是文件组织方式，
 * 既不参与 URL（那是 permalink 的事），也不参与分类（那是 front-matter 的事）。
 */
async function collectMarkdown(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) return collectMarkdown(full);
      if (!entry.isFile() || !entry.name.endsWith('.md')) return [];
      return [relative(CONTENT_DIR, full).split(sep).join('/')];
    }),
  );
  return files.flat();
}

/** 文件名里的语言后缀；`foo.zh-TW.md` → zh-TW。原文文件名不允许带它 */
function localeFromFileName(fileName: string): TranslatedLocale | undefined {
  const base = fileName.split('/').pop() ?? fileName;
  for (const locale of PREFIXED_LOCALES) {
    if (isTranslatedLocale(locale) && base.endsWith(`.${locale}.md`)) return locale;
  }
  return undefined;
}

/**
 * 读取全部原文与译文。生产构建只读一次；开发模式每次请求重读，改完 Markdown 刷新即可生效。
 *
 * 译文按 `translationOf` 挂到原文上，不看目录 —— 移动源文件不会丢译文；
 * 找不到原文、同一语言重复、原文 permalink 重复都直接让构建失败。
 */
export async function getAllArticles(): Promise<Article[]> {
  const shouldCache = process.env.NODE_ENV === 'production';
  if (shouldCache && cache) return cache;

  // 排序让读取顺序与文件系统无关，报错和构建产物都可复现
  const files = (await collectMarkdown(CONTENT_DIR)).sort();

  const articles: Article[] = [];
  const translations: LoadedTranslation[] = [];
  const sourceFiles = new Map<string, string>();
  const translationFiles = new Map<string, string>();

  for (const fileName of files) {
    const raw = await readFile(join(CONTENT_DIR, fileName), 'utf8');
    const { data, content } = matter(raw);
    const record = data as Record<string, unknown>;
    const suffixLocale = localeFromFileName(fileName);

    if (record.translationOf !== undefined) {
      if (!suffixLocale) {
        throw new Error(
          `译文文件名必须以 .en.md 或 .zh-TW.md 结尾：src/content/articles/${fileName}`,
        );
      }
      validateTranslation(fileName, suffixLocale, record, content);
      translations.push({
        fileName,
        locale: suffixLocale,
        translationOf: String(record.translationOf),
        title: String(record.title),
        description: String(record.description),
        body: content,
        sourceHash: String(record.sourceHash),
        engine: record.engine === undefined ? undefined : String(record.engine),
        translatedAt: record.translatedAt === undefined ? undefined : toDateString(record.translatedAt),
        reviewed: record.reviewed === true,
      });
      continue;
    }

    if (suffixLocale) {
      throw new Error(
        `原文文件名不能以 .${suffixLocale}.md 结尾：src/content/articles/${fileName}\n` +
          '若这是译文，请补 `translationOf`、`locale`、`sourceHash`；若是原文，请改名。',
      );
    }

    validate(fileName, record, content);
    const article: Article = {
      ...toMeta(record, content),
      body: content,
      translations: {},
    };

    const duplicateOf = sourceFiles.get(article.permalink);
    if (duplicateOf) {
      throw new Error(
        `原文 permalink 重复：${article.permalink}\n` +
          `  两份文件：${duplicateOf} 与 ${fileName}`,
      );
    }
    sourceFiles.set(article.permalink, fileName);
    articles.push(article);
  }

  const byPermalink = new Map<string, Article>();
  for (const article of articles) byPermalink.set(article.permalink, article);

  for (const translation of translations) {
    const article = byPermalink.get(translation.translationOf);
    if (!article) {
      throw new Error(
        `译文找不到对应原文：src/content/articles/${translation.fileName}\n` +
          `  translationOf: ${translation.translationOf}`,
      );
    }

    const translationKey = `${translation.translationOf}::${translation.locale}`;
    const otherFile = translationFiles.get(translationKey);
    if (otherFile) {
      throw new Error(
        `同一篇文章的 ${translation.locale} 译文重复：${translation.translationOf}\n` +
          `  两份文件：${otherFile} 与 ${translation.fileName}`,
      );
    }
    translationFiles.set(translationKey, translation.fileName);

    article.translations[translation.locale] = {
      locale: translation.locale,
      title: translation.title,
      description: translation.description,
      body: translation.body,
      minutes: readingTime(translation.body, translation.locale),
      sourceHash: translation.sourceHash,
      engine: translation.engine,
      translatedAt: translation.translatedAt,
      reviewed: translation.reviewed,
      stale:
        sourceHash({
          title: article.title,
          description: article.description,
          body: article.body,
        }) !== translation.sourceHash,
    };
  }

  const sorted = articles.sort((a, b) => (a.date < b.date ? 1 : -1));
  if (shouldCache) cache = sorted;
  return sorted;
}

export async function getArticleBySlug(slug: string): Promise<Article | undefined> {
  const all = await getAllArticles();
  return all.find((a) => a.slug === slug);
}

/** 按分类聚合，供文章页与分类页使用。次序由 CATEGORY_ORDER 决定 */
export async function getCategoryCounts(): Promise<{ name: string; count: number }[]> {
  const all = await getAllArticles();
  const counts = new Map<string, number>();
  for (const a of all) {
    for (const c of a.categories) counts.set(c, (counts.get(c) ?? 0) + 1);
  }

  const rank = (name: string) => {
    const index = CATEGORY_ORDER.indexOf(name);
    return index === -1 ? CATEGORY_ORDER.length : index;
  };

  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
}

/**
 * 相关文章：按共享标签数排序，同样多时先给新的。
 * 一篇共享标签都没有就不返回 —— 硬凑出来的"相关"比没有更糟。
 *
 * 只返回原文实体；调用方按当前语言解析标题与正文。
 */
export async function getRelatedArticles(
  article: { permalink: string; tags: string[] },
  limit = 3,
): Promise<Article[]> {
  const all = await getAllArticles();
  return all
    .filter((a) => a.permalink !== article.permalink)
    .map((a) => ({ article: a, shared: a.tags.filter((t) => article.tags.includes(t)).length }))
    .filter((entry) => entry.shared > 0)
    .sort((a, b) => b.shared - a.shared || (a.article.date < b.article.date ? 1 : -1))
    .slice(0, limit)
    .map((entry) => entry.article);
}
