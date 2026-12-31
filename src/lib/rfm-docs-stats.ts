import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * RFM 技术文档章节页的字数与预计阅读时间（构建期从 MDX 原文统计）。
 *
 * 不计：frontmatter、围栏代码块、MDX 标签与属性（如 source 路径）、标题锚点标记、
 * 链接 URL 与 Markdown 符号；计入：正文、列表、表格、提示块、实现细节块与行内代码里的文字。
 * 中文页按汉字逐字 + 英文/数字词计（300 字/分钟），英文页按英文/数字词计（夹带汉字逐字，
 * 200 词/分钟），向上取整且最少 1 分钟。
 */

type DocLocale = 'zh' | 'en';

const DOCS_DIR = path.join(process.cwd(), 'src/content/rfm/docs');
const WORDS_PER_MINUTE: Record<DocLocale, number> = { zh: 300, en: 200 };

export interface RfmDocStats {
  words: number;
  minutes: number;
}

/** 去掉不参与计数的部分，保留读者能看到的正文文字。 */
export function stripMdxForCount(raw: string): string {
  return (
    raw
      // frontmatter
      .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
      // fenced code blocks
      .replace(/^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$/gm, ' ')
      // HTML comments
      .replace(/<!--[\s\S]*?-->/g, ' ')
      // MDX component tags (attributes such as source paths are not prose)
      .replace(/<[^>]+>/g, ' ')
      // heading anchors: [#id] and the optional [toc] marker
      .replace(/\[#[\w-]+\](\s*\[toc\])?/g, ' ')
      // links and images: keep the visible text, drop the URL
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      // table separator rows
      .replace(/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/gm, ' ')
  );
}

/** 汉字逐字计 1，英文/数字词（含标识符与路径）各计 1。 */
export function countDocWords(text: string): number {
  const han = text.match(/\p{Script=Han}/gu)?.length ?? 0;
  const words = text.match(/[A-Za-z0-9]+(?:[._:/'-][A-Za-z0-9]+)*/g)?.length ?? 0;
  return han + words;
}

export function estimateReadingMinutes(words: number, locale: DocLocale): number {
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE[locale]));
}

export function getRfmDocStats(slug: string, locale: DocLocale): RfmDocStats {
  const file = path.join(DOCS_DIR, `${slug}.${locale}.mdx`);
  const raw = readFileSync(file, 'utf8');
  const words = countDocWords(stripMdxForCount(raw));
  return { words, minutes: estimateReadingMinutes(words, locale) };
}
