import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import Snowfall from '@/components/Snowfall';
import '@/styles/snowfall.css';

/**
 * RFM 独立页面的英文 root layout。与中文版共用字体与各页面自己的样式（见 (rfm-zh)/layout.tsx 说明）。
 */
export default function RfmEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        {children}
        <Snowfall />
      </body>
    </html>
  );
}
