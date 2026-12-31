/**
 * MDX 正文里的「实现细节」块（在 .mdx 里写 <RfmDocsImpl source="src/logging.rs">…</RfmDocsImpl>，
 * 由 RfmDocsView 通过 MDX components 传入）。用来把实现层（文件位置、函数名、边界规则）从策略叙述里分出来：
 * 原生 <details> 默认展开、可点击摘要折叠，服务端渲染，没有客户端 JS。
 * label 由 RfmDocsView 按当前语言注入；source 是可选的源码位置（等宽显示在摘要右侧）。
 * 样式见 rfm-docs.css 的 .rfm-docs-impl（浅灰底 + 细边框的弱化面板）。
 */
export interface RfmDocsImplProps {
  source?: string;
  children: React.ReactNode;
}

export default function RfmDocsImpl({
  label,
  source,
  children,
}: RfmDocsImplProps & { label: string }) {
  return (
    <details className="rfm-docs-impl" open>
      <summary className="rfm-docs-impl__summary">
        <svg className="rfm-docs-impl__chevron" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
        <span className="rfm-docs-impl__label">{label}</span>
        {source ? <span className="rfm-docs-impl__source">{source}</span> : null}
      </summary>
      <div className="rfm-docs-impl__body">{children}</div>
    </details>
  );
}
