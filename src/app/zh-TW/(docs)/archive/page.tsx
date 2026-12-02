import type { Metadata } from 'next';
import ArchiveView from '@/views/ArchiveView';
import { getDictionary } from '@/lib/i18n';
import { buildMetadata } from '@/lib/seo';

const locale = 'zh-TW' as const;
const dict = getDictionary(locale);

export const metadata: Metadata = buildMetadata({
  path: '/archive/',
  locale,
  title: dict.archive.title,
  description: dict.archive.description,
});

export default function ZhTwArchivePage() {
  return <ArchiveView locale={locale} />;
}
