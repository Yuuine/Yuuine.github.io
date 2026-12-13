import type { ResolvedArticle } from './localize';
import { DEFAULT_LOCALE, localeHref, type Locale } from './i18n';
import { SITE, absoluteUrl } from './site';

/**
 * JSON-LD 结构化数据。
 *
 * 页面上的标题、时间、作者对人是一目了然的，对机器只是一堆文本 ——
 * 这里把它们写成 schema.org 的断言，搜索引擎不必去猜哪块是正文、谁写的、什么时候改过。
 */

function personSchema() {
  return {
    '@type': 'Person',
    name: SITE.author,
    url: SITE.url,
    sameAs: [SITE.github],
  };
}

export function webSiteSchema(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.title,
    url: SITE.url,
    inLanguage: locale,
    author: personSchema(),
  };
}

export function blogPostingSchema(article: ResolvedArticle, locale: Locale) {
  // 回退页展示的是中文正文、canonical 也指中文，结构化数据必须跟着 canonical 走，
  // 否则同一个 URL 会对搜索引擎断言两种语言。
  const canonicalLocale = article.fallback ? DEFAULT_LOCALE : locale;
  const url = absoluteUrl(localeHref(canonicalLocale, article.permalink));

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.description,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    datePublished: new Date(article.date).toISOString(),
    dateModified: new Date(article.updated).toISOString(),
    inLanguage: canonicalLocale,
    ...(canonicalLocale !== DEFAULT_LOCALE
      ? {
          translationOfWork: {
            '@type': 'BlogPosting',
            '@id': absoluteUrl(article.permalink),
            inLanguage: DEFAULT_LOCALE,
          },
        }
      : {}),
    author: personSchema(),
    keywords: article.tags.join(', '),
    articleSection: article.categories.join(', '),
  };
}
