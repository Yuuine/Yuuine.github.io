import type { Metadata } from 'next';
import RootShell from '@/components/RootShell';
import { buildRootMetadata } from '@/lib/seo';

/** /zh-TW 的 root layout，结构与 app/en/layout.tsx 相同 */
export const metadata: Metadata = buildRootMetadata('zh-TW');

export default function ZhTwRootLayout({ children }: { children: React.ReactNode }) {
  return <RootShell locale="zh-TW">{children}</RootShell>;
}
