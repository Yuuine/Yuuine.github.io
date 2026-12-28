import type { Metadata } from 'next';
import { SITE } from '@/lib/site';
import { rfmCopy, type RfmLocale } from './copy';

export type RfmPage = 'home' | 'features';

const PATHS: Record<RfmPage, Record<RfmLocale, string>> = {
  home: { zh: '/rfm/', en: '/rfm/en/' },
  features: { zh: '/rfm/features/', en: '/rfm/en/features/' },
};

/** RFM 独立页面的元信息：canonical、hreflang 与分享卡。 */
export function rfmMetadata(locale: RfmLocale, page: RfmPage = 'home'): Metadata {
  const c = rfmCopy[locale];
  const meta = page === 'features' ? c.featureDetail.meta : c.meta;
  const url = `${SITE.url}${PATHS[page][locale]}`;
  const ogImage = `${SITE.url}/rfm/main-window.png`;

  return {
    metadataBase: new URL(SITE.url),
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: url,
      languages: {
        'zh-CN': `${SITE.url}${PATHS[page].zh}`,
        en: `${SITE.url}${PATHS[page].en}`,
        'x-default': `${SITE.url}${PATHS[page].zh}`,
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
