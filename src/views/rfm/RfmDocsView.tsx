import { rfmDocsSource } from '@/lib/rfm-docs-source';
import { rfmCopy, type RfmLocale } from './copy';
import RfmDocsCallout from './RfmDocsCallout';
import RfmDocsDiagram, { type RfmDocsDiagramProps } from './RfmDocsDiagram';
import type { RfmDocsFigureLabels } from './RfmDocsFigure';
import RfmDocsPage from './RfmDocsPage';

/**
 * RFM 技术文档页的视图（服务端）：从 Fumadocs 内容源取当前章节（src/content/rfm/docs/<slug>.<locale>.mdx），
 * 在服务端渲染 MDX 正文与 h1，再把渲染结果、TOC 与页面的交互部分（RfmDocsPage）组合起来。
 * .mdx 里直接写 <RfmDocsDiagram ... /> / <RfmDocsCallout ...>，不需要 import；
 * 图组件放大查看的界面文案按当前语言在这里注入。
 */
export default async function RfmDocsView({
  locale,
  slug,
}: {
  locale: RfmLocale;
  slug: string;
}) {
  const page = rfmDocsSource.getPage([slug], locale);
  if (!page) {
    throw new Error(
      `[rfm-docs] 找不到章节 "${slug}"（${locale}）：请确认 src/content/rfm/docs/${slug}.${locale}.mdx 存在且 frontmatter 合法`,
    );
  }

  const { body: MDX, toc } = await page.data.load();
  const title = page.data.title;
  const c = rfmCopy[locale].docs;
  const figureLabels: RfmDocsFigureLabels = {
    zoom: c.zoomFigure,
    close: c.closeFigure,
    zoomIn: c.zoomIn,
    zoomOut: c.zoomOut,
    fit: c.zoomFit,
    level: c.zoomLevel,
    controls: c.zoomControls,
  };
  const mdxComponents = {
    RfmDocsDiagram: (props: RfmDocsDiagramProps) => <RfmDocsDiagram {...props} labels={figureLabels} />,
    RfmDocsCallout,
  };

  return (
    <RfmDocsPage
      locale={locale}
      slug={slug}
      title={title}
      toc={toc.map((item) => ({
        id: item.url.replace(/^#/, ''),
        title: item.title,
        depth: item.depth,
      }))}
    >
      <h1>{title}</h1>
      <MDX components={mdxComponents} />
    </RfmDocsPage>
  );
}
