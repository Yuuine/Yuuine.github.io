import SiteChrome from './SiteChrome';
import type { Locale } from '@/lib/i18n';

/**
 * 根布局外壳。
 *
 * 中文留在根路径，/en 与 /zh-TW 各是一个静态分支；Next 只允许 root layout
 * 渲染 <html>，所以每个分支各有一个 layout（(zh)/、app/en/、app/zh-TW/），
 * <html>/<body> 收敛到这里，剩下的站点外壳交给 SiteChrome。
 */
export default function RootShell({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <SiteChrome locale={locale}>{children}</SiteChrome>
      </body>
    </html>
  );
}
