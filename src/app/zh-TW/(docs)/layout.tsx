import DocsShell from '@/components/DocsShell';
import { getDocsTree } from '@/lib/docs';

const locale = 'zh-TW' as const;

/** /zh-TW 下的文章区外壳 */
export default async function ZhTwDocsLayout({ children }: { children: React.ReactNode }) {
  const groups = await getDocsTree(locale);

  return (
    <DocsShell locale={locale} groups={groups}>
      {children}
    </DocsShell>
  );
}
