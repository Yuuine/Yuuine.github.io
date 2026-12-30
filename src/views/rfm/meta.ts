import type { Metadata } from 'next';
import { SITE } from '@/lib/site';
import { rfmCopy, type RfmLocale } from './copy';

export type RfmPage = 'home' | 'features';

const PATHS: Record<RfmPage, Record<RfmLocale, string>> = {
  home: { zh: '/rfm/', en: '/rfm/en/' },
  features: { zh: '/rfm/features/', en: '/rfm/en/features/' },
};

/** 文档子章节挂在两个固定的路由前缀下：/rfm/features/<slug>/（中文）与 /rfm/en/features/<slug>/（英文） */
const DOCS_BASE: Record<RfmLocale, string> = {
  zh: '/rfm/features/',
  en: '/rfm/en/features/',
};

/** canonical / hreflang / 分享卡的公共部分：两种页面只差标题、描述与一对路径 */
function buildRfmMetadata(
  locale: RfmLocale,
  meta: { title: string; description: string },
  paths: Record<RfmLocale, string>,
): Metadata {
  const c = rfmCopy[locale];
  const url = `${SITE.url}${paths[locale]}`;
  const ogImage = `${SITE.url}/rfm/main-window.png`;

  return {
    metadataBase: new URL(SITE.url),
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: url,
      languages: {
        'zh-CN': `${SITE.url}${paths.zh}`,
        en: `${SITE.url}${paths.en}`,
        'x-default': `${SITE.url}${paths.zh}`,
      },
    },
    openGraph: {
      type: 'website',
      url,
      siteName: 'RFM',
      locale: locale === 'zh' ? 'zh_CN' : 'en_US',
      title: meta.title,
      description: meta.description,
      images: [{ url: ogImage, width: 1120, height: 719, alt: c.hero.shotAlt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.title,
      description: meta.description,
      images: [ogImage],
    },
    icons: {
      icon: [{ url: '/rfm/app-icon.svg', type: 'image/svg+xml' }],
      apple: [{ url: '/rfm/app-icon.svg' }],
    },
  };
}

/** RFM 独立页面的元信息：canonical、hreflang 与分享卡。 */
export function rfmMetadata(locale: RfmLocale, page: RfmPage = 'home'): Metadata {
  const c = rfmCopy[locale];
  const meta = page === 'features' ? c.docs.meta : c.meta;
  return buildRfmMetadata(locale, meta, PATHS[page]);
}

/**
 * RFM 技术文档子章节（/rfm/features/<slug>/、/rfm/en/features/<slug>/）的元信息：
 * 标题用章节标题，描述优先用 frontmatter description，缺省回退到文档总描述。
 */
export function rfmChapterMetadata(
  locale: RfmLocale,
  slug: string,
  title: string,
  description?: string,
): Metadata {
  const c = rfmCopy[locale];
  const suffix = locale === 'zh' ? ' — RFM 技术文档' : ' — RFM docs';
  return buildRfmMetadata(
    locale,
    { title: `${title}${suffix}`, description: description ?? c.docs.meta.description },
    { zh: `${DOCS_BASE.zh}${slug}/`, en: `${DOCS_BASE.en}${slug}/` },
  );
}
