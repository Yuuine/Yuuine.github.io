import '@/styles/pages/rfm-features.css';
import '@/styles/pages/rfm-topbar.css';
import '@/styles/pages/rfm-docs.css';

/** RFM 技术文档页（/rfm/features/）的样式：Tailwind 的 rfm-features.css（外壳页脚）、rfm-topbar.css（顶栏）与 rfm-docs.css（三栏与 markdown 正文），仅此路由加载。 */
export default function RfmFeaturesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
