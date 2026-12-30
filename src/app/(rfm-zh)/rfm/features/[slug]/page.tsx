import type { Metadata } from 'next';
import { rfmDocsSource } from '@/lib/rfm-docs-source';
import RfmDocsView from '@/views/rfm/RfmDocsView';
import { rfmCopy } from '@/views/rfm/copy';
import { rfmChapterMetadata } from '@/views/rfm/meta';

interface Props {
  params: Promise<{ slug: string }>;
}

/** 章节集合由内容目录决定；第一篇「设计」（architecture）是文档首页，走 features/page.tsx，不在这里生成 */
export const dynamicParams = false;

export function generateStaticParams() {
  return rfmDocsSource
    .getPages('zh')
    .filter((page) => page.slugs.length === 1 && page.slugs[0] !== 'architecture')
    .map((page) => ({ slug: page.slugs[0] }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const chapter = rfmCopy.zh.docs.groups.flat().find((item) => item.id === slug);
  const page = rfmDocsSource.getPage([slug], 'zh');
  if (!chapter || !page) return {};
  return rfmChapterMetadata('zh', slug, chapter.title, page.data.description);
}

export default async function RfmZhFeatureChapterPage({ params }: Props) {
  const { slug } = await params;
  return <RfmDocsView locale="zh" slug={slug} />;
}
