/**
 * MDX 正文里的提示块（在 .mdx 里写 <RfmDocsCallout title="...">…</RfmDocsCallout>，
 * 由 RfmDocsView 通过 MDX components 传入）。用于把一条约定或规则从正文里拎出来，
 * 样式见 rfm-docs.css 的 .rfm-docs-callout（圆角信息卡：图标 + 标题 + 正文，无左侧竖条）。纯展示，无交互，在服务端渲染。
 */
export default function RfmDocsCallout({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <aside className="rfm-docs-callout" role="note" aria-label={title}>
      <div className="rfm-docs-callout__title">
        <span className="rfm-docs-callout__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9.5" />
            <path d="M12 11v5.5" />
            <path d="M12 7.5h.01" />
          </svg>
        </span>
        <span>{title}</span>
      </div>
      {children}
    </aside>
  );
}
