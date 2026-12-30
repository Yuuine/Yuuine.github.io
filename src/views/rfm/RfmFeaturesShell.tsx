import RfmTopbar from './RfmTopbar';
import { RfmDocsMenuButton } from './RfmDocsNav';
import { rfmCopy, type RfmLocale } from './copy';
import {
  RFM_CHANGELOG,
  RFM_DISCLAIMER,
  RFM_LICENSE,
  RFM_RELEASES,
  RFM_REPO,
} from './links';

/**
 * 文档页（/rfm/features/）的站点外壳：顶栏复用 RfmTopbar（与首页同一份悬浮玻璃条），
 * 窄屏下在顶栏里放左侧章节导航抽屉的开关；页脚用 Tailwind 书写，底色与顶线由 rfm-docs.css 的 .rfm-docs-footer 改成浅灰带，和白色正文地板区分开。
 * 外壳根节点挂 rfm-docs-shell（白底地板与文档页令牌，见 rfm-docs.css），
 * 顶栏样式走 rfm-topbar.css，文档三栏与 markdown 正文走 rfm-docs.css。
 */
export default function RfmFeaturesShell({
  locale,
  children,
}: {
  locale: RfmLocale;
  children: React.ReactNode;
}) {
  const c = rfmCopy[locale];
  const featuresHref = locale === 'zh' ? '/rfm/features/' : '/rfm/en/features/';
  const langHref = locale === 'zh' ? '/rfm/en/features/' : '/rfm/features/';

  return (
    <div className="rfm-docs-shell flex min-h-dvh flex-col">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
        href="#main"
      >
        {c.nav.skip}
      </a>

      <RfmTopbar
        locale={locale}
        page="features"
        menu={<RfmDocsMenuButton label={c.docs.openNav} />}
      />

      <main id="main" className="flex-1">
        {children}
      </main>

      <footer className="rfm-docs-footer">
        <div className="mx-auto max-w-[1120px] px-5 py-8 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/rfm/app-icon.svg"
                alt=""
                width={20}
                height={20}
                aria-hidden="true"
                className="size-5 rounded"
              />
              <span>{c.footer.tagline}</span>
            </div>
            <nav
              aria-label="RFM links"
              className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground"
            >
              <a className="transition-colors hover:text-foreground" href={featuresHref}>
                {c.nav.features}
              </a>
              <a
                className="transition-colors hover:text-foreground"
                href={RFM_REPO}
                target="_blank"
                rel="noreferrer noopener"
              >
                {c.footer.github}
              </a>
              <a
                className="transition-colors hover:text-foreground"
                href={RFM_RELEASES}
                target="_blank"
                rel="noreferrer noopener"
              >
                {c.footer.releases}
              </a>
              <a
                className="transition-colors hover:text-foreground"
                href={RFM_CHANGELOG}
                target="_blank"
                rel="noreferrer noopener"
              >
                {c.footer.changelog}
              </a>
              <a
                className="transition-colors hover:text-foreground"
                href={RFM_LICENSE}
                target="_blank"
                rel="noreferrer noopener"
              >
                {c.footer.license}
              </a>
              <a
                className="transition-colors hover:text-foreground"
                href={RFM_DISCLAIMER}
                target="_blank"
                rel="noreferrer noopener"
              >
                {c.footer.usage}
              </a>
            </nav>
          </div>
          <p className="mt-6 text-xs text-muted-foreground">
            {c.footer.copy} ·{' '}
            <a className="transition-colors hover:text-foreground" href="https://www.yuuine.cn">
              {c.footer.site}
            </a>{' '}
            ·{' '}
            <a
              className="transition-colors hover:text-foreground"
              href={langHref}
              hrefLang={locale === 'zh' ? 'en' : 'zh-CN'}
              aria-label={c.nav.langLabel}
            >
              {c.nav.lang}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
