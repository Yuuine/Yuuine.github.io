import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import matter from 'gray-matter';
import { readingTime } from './markdown';

const CONTENT_DIR = join(process.cwd(), 'src/content/articles');

/** 必填字段。漏掉任何一个都直接让构建失败，而不是生成一个残缺页面 */
const REQUIRED_FIELDS = ['title', 'date', 'description', 'categories', 'tags', 'permalink'] as const;

/**
 * 分类的展示次序：从 AI 到基础设施。
 *
 * 不按篇数排 —— 现在的分类都在 1～3 篇，按篇数排会让左栏在发一篇新文章后整组跳位。
 * 新增分类要加进这里，漏掉的排在末尾（按名称）。
 */
const CATEGORY_ORDER = ['ai', 'mcp', 'rag', 'java', 'juc', 'sql', 'devops', 'distributed'];

/** permalink 必须形如 /ai/mcp/example/ */
const PERMALINK_PATTERN = /^\/[^\s]*\/$/;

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

export interface Article extends ArticleMeta {
  body: string;
}

function toArray(value: unknown): string[] {
  return (Array.isArray(value) ? value : [value])
    .filter((v) => v !== undefined && v !== null && v !== '')
    .map((v) => String(v).trim());
}

/**
 * 校验 front-matter 与正文。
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

function toMeta(data: Record<string, unknown>, body: string): ArticleMeta {
  const permalink = String(data.permalink);
  return {
    permalink,
    slug: permalink.replace(/^\/+|\/+$/g, ''),
    title: String(data.title),
    date: String(data.date),
    updated: String(data.updated ?? data.date),
    description: String(data.description ?? ''),
    categories: toArray(data.categories).map((c) => c.toLowerCase()),
    tags: toArray(data.tags).map((t) => t.toLowerCase()),
    math: Boolean(data.math),
    minutes: readingTime(body),
  };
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

/** 读取全部文章。生产构建只读一次；开发模式每次请求重读，改完 Markdown 刷新即可生效 */
export async function getAllArticles(): Promise<Article[]> {
  const shouldCache = process.env.NODE_ENV === 'production';
  if (shouldCache && cache) return cache;

  // 排序让读取顺序与文件系统无关，报错和构建产物都可复现
  const files = (await collectMarkdown(CONTENT_DIR)).sort();

  const articles = await Promise.all(
    files.map(async (fileName) => {
      const raw = await readFile(join(CONTENT_DIR, fileName), 'utf8');
      const { data, content } = matter(raw);
      validate(fileName, data as Record<string, unknown>, content);
      return { ...toMeta(data as Record<string, unknown>, content), body: content };
    }),
  );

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
 */
export async function getRelatedArticles(article: Article, limit = 3): Promise<Article[]> {
  const all = await getAllArticles();
  return all
    .filter((a) => a.permalink !== article.permalink)
    .map((a) => ({ article: a, shared: a.tags.filter((t) => article.tags.includes(t)).length }))
    .filter((entry) => entry.shared > 0)
    .sort((a, b) => b.shared - a.shared || (a.article.date < b.article.date ? 1 : -1))
    .slice(0, limit)
    .map((entry) => entry.article);
}
