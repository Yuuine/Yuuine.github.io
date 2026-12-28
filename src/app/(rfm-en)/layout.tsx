import '@/styles/pages/rfm.css';
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';

/** RFM 独立页面的英文 root layout。与中文版共用 rfm.css、Geist 字体和同一套视图。 */
export default function RfmEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
