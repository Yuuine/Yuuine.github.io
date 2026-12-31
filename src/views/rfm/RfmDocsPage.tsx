'use client';

import RfmFeaturesShell from './RfmFeaturesShell';
import RfmDocsEnhance from './RfmDocsEnhance';
import { RfmDocsNavProvider, RfmDocsSidebar } from './RfmDocsNav';
import RfmDocsToc, { type RfmDocsTocEntry } from './RfmDocsToc';
import { rfmCopy, type RfmLocale } from './copy';

interface RfmDocsPagerLink {
  href: string;
  title: string;
}

const numberFormat = new Intl.NumberFormat('en-US');

const ARROW_LEFT = (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path
      d="M10 3 5 8l5 5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ARROW_RIGHT = (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path
      d="M6 3l5 5-5 5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const META_ICON_PROPS = {
  className: 'rfm-docs-chapter-meta__icon',
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

const META_ICONS = {
  words: (
    <svg {...META_ICON_PROPS}>
      <path d="M3 4.5h10M3 8h10M3 11.5h6" />
    </svg>
  ),
  minutes: (
    <svg {...META_ICON_PROPS}>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 4.8v3.4l2.2 1.3" />
    </svg>
  ),
  updated: (
    <svg {...META_ICON_PROPS}>
      <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
      <path d="M2.5 6.8h11M5.5 2.5v2M10.5 2.5v2" />
    </svg>
  ),
};

/** 把文案模板里的 {n} 换成数值，数值用 __value 加粗一档颜色。 */
function renderMetaLabel(template: string, value: string) {
  const [before, after = ''] = template.split('{n}');
  return (
    <>
      {before}
      <span className="rfm-docs-chapter-meta__value">{value}</span>
      {after}
    </>
  );
}

/**
 * 文档页的客户端组合：外壳（顶栏的抽屉开关）、左侧章节导航、正文与本页目录
 * 放在同一个客户端边界里，窄屏导航抽屉的开关状态才能通过 context 在顶栏和导航之间共享。
 * 页眉渲染章节标题与标题下的元信息（字数、预计阅读时间、更新时间），正文由服务端的
 * RfmDocsView 用 Fumadocs 的 MDX 组件渲染好后以 children 传入，页尾是上一章 / 下一章导航；
 * TOC 也是 Fumadocs 从正文标题里提取的（rehype-toc）。
 */
export default function RfmDocsPage({
  locale,
  slug,
  title,
  updated,
  words,
  minutes,
  prev,
  next,
  toc,
  children,
}: {
  locale: RfmLocale;
  slug: string;
  title: string;
  updated: string;
  words: number;
  minutes: number;
  prev?: RfmDocsPagerLink;
  next?: RfmDocsPagerLink;
  toc: RfmDocsTocEntry[];
  children: React.ReactNode;
}) {
  const d = rfmCopy[locale].docs;
  const wordText = numberFormat.format(words);

  return (
    <RfmDocsNavProvider>
      <RfmFeaturesShell locale={locale}>
        <div className="rfm-docs">
          <RfmDocsSidebar locale={locale} current={slug} />

          <div className="rfm-docs__main">
            <article className="md" aria-label={title}>
              <header className="rfm-docs-chapter-head">
                <h1>{title}</h1>
                <p className="rfm-docs-chapter-meta">
                  <span className="rfm-docs-chapter-meta__item">
                    {META_ICONS.words}
                    <span>{renderMetaLabel(d.wordsLabel, wordText)}</span>
                  </span>
                  <span className="rfm-docs-chapter-meta__item">
                    {META_ICONS.minutes}
                    <span>{renderMetaLabel(d.minutesLabel, String(minutes))}</span>
                  </span>
                  <span className="rfm-docs-chapter-meta__item">
                    {META_ICONS.updated}
                    <span>
                      {d.updatedPrefix}{' '}
                      <time className="rfm-docs-chapter-meta__value" dateTime={updated}>
                        {updated}
                      </time>
                    </span>
                  </span>
                </p>
              </header>
              {children}
              {(prev || next) && (
                <nav className="rfm-docs-pager" aria-label={d.pagerLabel}>
                  {prev && (
                    <a
                      className="rfm-docs-pager__link rfm-docs-pager__link--prev"
                      href={prev.href}
                    >
                      <span className="rfm-docs-pager__dir">
                        {ARROW_LEFT}
                        {d.prevChapter}
                      </span>
                      <span className="rfm-docs-pager__title">{prev.title}</span>
                    </a>
                  )}
                  {next && (
                    <a
                      className="rfm-docs-pager__link rfm-docs-pager__link--next"
                      href={next.href}
                    >
                      <span className="rfm-docs-pager__dir">
                        {d.nextChapter}
                        {ARROW_RIGHT}
                      </span>
                      <span className="rfm-docs-pager__title">{next.title}</span>
                    </a>
                  )}
                </nav>
              )}
            </article>
            <RfmDocsEnhance copyLabel={d.copyCode} copiedLabel={d.copied} />
          </div>

          <RfmDocsToc items={toc} label={d.tocLabel} />
        </div>
      </RfmFeaturesShell>
    </RfmDocsNavProvider>
  );
}
