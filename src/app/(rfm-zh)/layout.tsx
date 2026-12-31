import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import Snowfall from '@/components/Snowfall';
import { THEME_PREPAINT_SCRIPT } from '@/lib/theme';
import '@/styles/snowfall.css';
import '@/styles/pages/rfm-theme.css';

/**
 * RFM 独立页面的中文 root layout。
 * 只提供 <html>/<body> 与 Geist 字体，不套站点的 SiteChrome / 全局样式；
 * 样式按页面各自引入：/rfm/ 用 rfm.css，(home) 分组的 layout；
 * /rfm/features/ 用 Tailwind + shadcn/ui 的 rfm-features.css，features 分组的 layout。
 */
export default function RfmZhRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_PREPAINT_SCRIPT }} />
        {children}
        <Snowfall />
      </body>
    </html>
  );
}
