'use client';

import RfmFeaturesShell from './RfmFeaturesShell';
import RfmDocsEnhance from './RfmDocsEnhance';
import { RfmDocsNavProvider, RfmDocsSidebar } from './RfmDocsNav';
import RfmDocsToc, { type RfmDocsTocEntry } from './RfmDocsToc';
import { rfmCopy, type RfmLocale } from './copy';

/**
 * 文档页的客户端组合：外壳（顶栏的抽屉开关）、左侧章节导航、正文与本页目录
 * 放在同一个客户端边界里，窄屏导航抽屉的开关状态才能通过 context 在顶栏和导航之间共享。
 * 正文由服务端的 RfmDocsView 用 Fumadocs 的 MDX 组件渲染好后以 children 传入，
 * TOC 也是 Fumadocs 从正文标题里提取的（rehype-toc）。
 */
export default function RfmDocsPage({
  locale,
  slug,
  title,
  toc,
  children,
}: {
  locale: RfmLocale;
  slug: string;
  title: string;
  toc: RfmDocsTocEntry[];
  children: React.ReactNode;
}) {
  const d = rfmCopy[locale].docs;

  return (
    <RfmDocsNavProvider>
      <RfmFeaturesShell locale={locale}>
        <div className="rfm-docs">
          <RfmDocsSidebar locale={locale} current={slug} />

          <div className="rfm-docs__main">
            <article className="md" aria-label={title}>
              {children}
            </article>
            <RfmDocsEnhance copyLabel={d.copyCode} copiedLabel={d.copied} />
          </div>

          <RfmDocsToc items={toc} label={d.tocLabel} />
        </div>
      </RfmFeaturesShell>
    </RfmDocsNavProvider>
  );
}
