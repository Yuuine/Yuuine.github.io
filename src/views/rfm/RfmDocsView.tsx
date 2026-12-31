import { rfmDocsSource } from '@/lib/rfm-docs-source';
import { getRfmDocStats } from '@/lib/rfm-docs-stats';
import { rfmCopy, type RfmLocale } from './copy';
import RfmDocsCallout from './RfmDocsCallout';
import RfmDocsDiagram, { type RfmDocsDiagramProps } from './RfmDocsDiagram';
import RfmDocsImpl, { type RfmDocsImplProps } from './RfmDocsImpl';
import type { RfmDocsFigureLabels } from './RfmDocsFigure';
import RfmDocsPage from './RfmDocsPage';

/**
 * RFM 技术文档页的视图（服务端）：从 Fumadocs 内容源取当前章节（src/content/rfm/docs/<slug>.<locale>.mdx），
 * 在服务端渲染 MDX 正文、统计字数与阅读时间、按左侧导航顺序算相邻章节，再把结果、TOC 与页面的
 * 交互部分（RfmDocsPage）组合起来；章节标题与标题下的元信息由 RfmDocsPage 渲染。
 * .mdx 里直接写 <RfmDocsDiagram ... /> / <RfmDocsCallout ...> / <RfmDocsImpl ...>，不需要 import；
 * 图组件放大查看与实现细节块的界面文案按当前语言在这里注入。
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
  const updated = page.data.updated;
  const stats = getRfmDocStats(slug, locale);
  const chapters = rfmCopy[locale].docs.groups
    .flat()
    .flatMap((item) => (item.href ? [{ id: item.id, href: item.href, title: item.title }] : []));
  const at = chapters.findIndex((item) => item.id === slug);
  const prev = at > 0 ? chapters[at - 1] : undefined;
  const next = at >= 0 ? chapters[at + 1] : undefined;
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
    RfmDocsImpl: (props: RfmDocsImplProps) => <RfmDocsImpl {...props} label={c.implDetails} />,
  };

  return (
    <RfmDocsPage
      locale={locale}
      slug={slug}
      title={title}
      updated={updated}
      words={stats.words}
      minutes={stats.minutes}
      prev={prev ? { href: prev.href, title: prev.title } : undefined}
      next={next ? { href: next.href, title: next.title } : undefined}
      toc={toc.map((item) => ({
        id: item.url.replace(/^#/, ''),
        title: item.title,
      }))}
    >
      <MDX components={mdxComponents} />
    </RfmDocsPage>
  );
}
