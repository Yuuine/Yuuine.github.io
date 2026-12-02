import type { Metadata } from 'next';
import HomeView from '@/views/HomeView';
import { buildMetadata } from '@/lib/seo';

const locale = 'en' as const;

export const metadata: Metadata = buildMetadata({ path: '/', locale });

export default function EnHomePage() {
  return <HomeView locale={locale} />;
}
