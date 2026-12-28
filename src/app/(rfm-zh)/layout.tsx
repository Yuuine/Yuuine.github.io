import '@/styles/pages/rfm.css';
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';

/**
 * RFM 独立页面的中文 root layout。
 * 不套站点的 SiteChrome / 全局样式，只加载 rfm.css 与 Geist 字体（自托管）。
 */
export default function RfmZhRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
