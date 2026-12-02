import type { Metadata } from 'next';
import HomeView from '@/views/HomeView';
import { buildMetadata } from '@/lib/seo';

const locale = 'zh-TW' as const;

export const metadata: Metadata = buildMetadata({ path: '/', locale });

export default function ZhTwHomePage() {
  return <HomeView locale={locale} />;
}
