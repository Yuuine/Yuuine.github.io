import type { Metadata } from 'next';
import RootShell from '@/components/RootShell';
import { buildRootMetadata } from '@/lib/seo';

/**
 * /en 的 root layout。
 *
 * 文章路由单独放在 app/en 下（而不是继续用 [lang] catch-all）：根部的
 * (zh)/[...slug] 与 [lang]/[...slug] 会争同一批中文路径，dev 下 [lang]
 * 抢到后因 export 要求静态参数而 500。lang 变成静态段后，两边不再冲突。
 */
export const metadata: Metadata = buildRootMetadata('en');

export default function EnRootLayout({ children }: { children: React.ReactNode }) {
  return <RootShell locale="en">{children}</RootShell>;
}
