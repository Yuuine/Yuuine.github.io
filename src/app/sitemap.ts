import type { MetadataRoute } from 'next';
import { getAllArticles, getCategoryCounts } from '@/lib/articles';
import {
  DEFAULT_LOCALE,
  PREFIXED_LOCALES,
  isTranslatedLocale,
  type TranslatedLocale,
} from '@/lib/i18n';
import { rfmDocsSource } from '@/lib/rfm-docs-source';
import { SITE } from '@/lib/site';

// 静态导出下，约定文件必须显式声明为静态，否则构建报错
export const dynamic = 'force-static';

type Entry = MetadataRoute.Sitemap[number];

/** 界面页在三种语言下是真的三份内容，互相声明为语言替代版本 */
const UI_ROUTES: ReadonlyArray<{ path: string; priority: number; changeFrequency: Entry['changeFrequency'] }> = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/articles/', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/archive/', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/projects/', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/about/', priority: 0.6, changeFrequency: 'yearly' },
];

/**
 * sitemap.xml —— 绝对 URL 一律走 SITE.url，保证与 canonical 指向同一域名。
 *
 * 文章只为真实存在的语言生成条目：中文原文永远在；en / zh-TW 只在有译文时加入，
 * 并声明完整的 alternates。没有译文的中文回退页不进 sitemap。
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, categories] = await Promise.all([getAllArticles(), getCategoryCounts()]);
  const locales = [DEFAULT_LOCALE, ...PREFIXED_LOCALES];

  const href = (locale: string, path: string) =>
    locale === DEFAULT_LOCALE ? `${SITE.url}${path}` : `${SITE.url}/${locale}${path}`;

  const uiRoutes: MetadataRoute.Sitemap = UI_ROUTES.flatMap((route) =>
    locales.map((locale) => ({
      url: href(locale, route.path),
      changeFrequency: route.changeFrequency,
      priority: route.priority,
      alternates: {
        languages: Object.fromEntries(locales.map((l) => [l, href(l, route.path)])),
      },
    })),
  );

  // 分类页是主题入口，和界面页一样在三种语言下各有一份
  const categoryRoutes: MetadataRoute.Sitemap = categories.flatMap((c) =>
    locales.map((locale) => ({
      url: href(locale, `/category/${c.name}/`),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
      alternates: {
        languages: Object.fromEntries(locales.map((l) => [l, href(l, `/category/${c.name}/`)])),
      },
    })),
  );

  const articleRoutes: MetadataRoute.Sitemap = articles.flatMap((article) => {
    const translated = PREFIXED_LOCALES.filter(
      (locale): locale is TranslatedLocale =>
        isTranslatedLocale(locale) && article.translations[locale] !== undefined,
    );

    const languages: Record<string, string> = Object.fromEntries([
      [DEFAULT_LOCALE, href(DEFAULT_LOCALE, article.permalink)],
      ...translated.map((locale) => [locale, href(locale, article.permalink)]),
    ]);

    const zhEntry: Entry = {
      url: href(DEFAULT_LOCALE, article.permalink),
      // 用 updated 而不是 date：改了老文章，sitemap 才会跟着动
      lastModified: new Date(article.updated),
      changeFrequency: 'monthly',
      priority: 0.8,
      ...(translated.length > 0 ? { alternates: { languages } } : {}),
    };

    const translatedEntries: Entry[] = translated.map((locale) => ({
      url: href(locale, article.permalink),
      lastModified: new Date(article.translations[locale]?.translatedAt ?? article.updated),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages },
    }));

    return [zhEntry, ...translatedEntries];
  });

  // RFM 独立站：只有简体中文与英文两份，路径也不走 localeHref 的前缀规则。
  // 技术文档的章节从内容源列出：architecture 是文档首页，其余 slug 各自一条路由。
  const rfmPages: Array<Record<'zh-CN' | 'en', string>> = [
    {
      'zh-CN': `${SITE.url}/rfm/`,
      en: `${SITE.url}/rfm/en/`,
    },
    {
      'zh-CN': `${SITE.url}/rfm/features/`,
      en: `${SITE.url}/rfm/en/features/`,
    },
    ...rfmDocsSource
      .getPages('zh')
      .filter((page) => page.slugs.length === 1 && page.slugs[0] !== 'architecture')
      .map((page) => ({
        'zh-CN': `${SITE.url}/rfm/features/${page.slugs[0]}/`,
        en: `${SITE.url}/rfm/en/features/${page.slugs[0]}/`,
      })),
  ];
  const rfmRoutes: MetadataRoute.Sitemap = rfmPages.flatMap((languages) =>
    Object.values(languages).map((url) => ({
      url,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
      alternates: { languages },
    })),
  );

  return [...uiRoutes, ...rfmRoutes, ...categoryRoutes, ...articleRoutes];
}
