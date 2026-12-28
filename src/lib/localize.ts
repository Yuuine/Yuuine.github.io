import {
  getArticleBySlug,
  getAllArticles,
  type Article,
  type ArticleMeta,
  type ArticleTranslation,
} from './articles';
import { projects, type Localized, type Project } from '@/data/projects';
import { DEFAULT_LOCALE, LOCALES, type Locale, type TranslatedLocale } from './i18n';

/** 按当前语言取项目文本，没有译文就回退到简体中文 */
function pick(value: Localized, locale: Locale): string {
  return value[locale] ?? value['zh-CN'];
}

/** 某个语言下的项目：所有可翻译字段已经是当前语言的纯文本 */
export interface ResolvedProject extends Omit<Project, 'name' | 'summary' | 'detail' | 'coverAlt'> {
  name: string;
  summary: string;
  detail?: string;
  coverAlt?: string;
}

export function getLocalizedProjects(locale: Locale): ResolvedProject[] {
  return projects.map((p) => ({
    ...p,
    name: pick(p.name, locale),
    summary: pick(p.summary, locale),
    detail: p.detail && pick(p.detail, locale),
    coverAlt: p.coverAlt && pick(p.coverAlt, locale),
  }));
}

/**
 * 一篇文章在某个语言下的完整表现。
 *
 * 视图与 SEO 只读这个类型，不再直接读原文的 title/body —— 否则每个页面
 * 都要自己判断「当前语言有没有译文」，那正是这次改造要消掉的重复判断。
 */
export interface ResolvedArticle extends ArticleMeta {
  body: string;
  /** 当前语言没有译文，正文回退到中文原文 */
  fallback: boolean;
  /** 有译文但未标 reviewed，即机器翻译 */
  machine: boolean;
  /** 译文生成后原文又改过 */
  stale: boolean;
  translatedAt?: string;
  translation?: ArticleTranslation;
  /** 真实存在的语言：中文 + 有译文的语言。用于 hreflang 与 sitemap */
  availableLocales: Locale[];
  /**
   * 传给 buildMetadata 的语言集合。
   * 回退页只声明中文，避免把同一份中文正文声明成某语言的替代版本。
   */
  seoLocales: Locale[];
}

/** 中文永远存在；其余语言只看有没有译文 */
function availableLocales(article: Article): Locale[] {
  return LOCALES.filter(
    (locale) => locale === DEFAULT_LOCALE || article.translations[locale as TranslatedLocale] !== undefined,
  );
}

function baseMeta(article: Article): ArticleMeta {
  return {
    permalink: article.permalink,
    slug: article.slug,
    title: article.title,
    date: article.date,
    updated: article.updated,
    description: article.description,
    categories: article.categories,
    tags: article.tags,
    math: article.math,
    minutes: article.minutes,
  };
}

/**
 * 把原文解析成指定语言下的文章。
 *
 * 三种状态：
 * - 中文：永远读原文；
 * - 非中文且有译文：读译文，machine 由 reviewed 决定；
 * - 非中文且无译文：回退中文正文，canonical 与 hreflang 都只认中文。
 */
export function resolveArticle(article: Article, locale: Locale): ResolvedArticle {
  const locales = availableLocales(article);

  if (locale === DEFAULT_LOCALE) {
    return {
      ...baseMeta(article),
      body: article.body,
      fallback: false,
      machine: false,
      stale: false,
      availableLocales: locales,
      seoLocales: locales,
    };
  }

  const translation = article.translations[locale as TranslatedLocale];
  if (translation) {
    return {
      ...baseMeta(article),
      title: translation.title,
      description: translation.description,
      minutes: translation.minutes,
      body: translation.body,
      fallback: false,
      machine: !translation.reviewed,
      stale: translation.stale,
      translatedAt: translation.translatedAt,
      translation,
      availableLocales: locales,
      seoLocales: locales,
    };
  }

  return {
    ...baseMeta(article),
    body: article.body,
    fallback: true,
    machine: false,
    stale: false,
    availableLocales: locales,
    seoLocales: [DEFAULT_LOCALE],
  };
}

/** 按语言解析全部文章，次序保持原文的发布时间倒序 */
export async function getLocalizedArticles(locale: Locale): Promise<ResolvedArticle[]> {
  const articles = await getAllArticles();
  return articles.map((article) => resolveArticle(article, locale));
}

export async function getLocalizedArticleBySlug(
  slug: string,
  locale: Locale,
): Promise<ResolvedArticle | undefined> {
  const article = await getArticleBySlug(slug);
  return article ? resolveArticle(article, locale) : undefined;
}
