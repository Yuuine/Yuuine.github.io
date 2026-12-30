import '@/styles/pages/rfm.css';
import '@/styles/pages/rfm-topbar.css';

/** RFM 首页（/rfm/）的样式：统一的悬浮顶栏 rfm-topbar.css + 手写 rfm.css，与功能页的 Tailwind 样式互不加载。 */
export default function RfmHomeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
