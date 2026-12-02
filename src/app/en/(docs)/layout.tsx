import DocsShell from '@/components/DocsShell';
import { getDocsTree } from '@/lib/docs';

const locale = 'en' as const;

/** /en 下的文章区外壳。语言现在是静态路径段，文档树按 en 取 href */
export default async function EnDocsLayout({ children }: { children: React.ReactNode }) {
  const groups = await getDocsTree(locale);

  return (
    <DocsShell locale={locale} groups={groups}>
      {children}
    </DocsShell>
  );
}
