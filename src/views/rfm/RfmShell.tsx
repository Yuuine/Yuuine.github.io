import { rfmCopy, type RfmLocale } from './copy';
import { ArrowUpRightIcon, GitHubIcon } from './icons';
import { RFM_CHANGELOG, RFM_DISCLAIMER, RFM_LICENSE, RFM_RELEASES, RFM_REPO } from './links';

function Logo({ size = 24 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/rfm/app-icon.svg" alt="" width={size} height={size} aria-hidden="true" />
  );
}

/** RFM 独立页面共用的外壳：顶栏（全站唯一毛玻璃）与页脚。 */
export default function RfmShell({
  locale,
  page,
  children,
}: {
  locale: RfmLocale;
  page: 'home' | 'features';
  children: React.ReactNode;
}) {
  const c = rfmCopy[locale];
  const homeHref = locale === 'zh' ? '/rfm/' : '/rfm/en/';
  const featuresHref = locale === 'zh' ? '/rfm/features/' : '/rfm/en/features/';
  const downloadHref = page === 'home' ? '#download' : `${homeHref}#download`;
  const langHref =
    page === 'features'
      ? locale === 'zh'
        ? '/rfm/en/features/'
        : '/rfm/features/'
      : locale === 'zh'
        ? '/rfm/en/'
        : '/rfm/';

  return (
    <div className="rfm" lang={locale === 'zh' ? 'zh-CN' : 'en'}>
      <a className="rfm-skip" href="#main">
        {c.nav.skip}
      </a>

      <header className="rfm-nav">
        <div className="rfm-wrap rfm-nav__inner">
          <a className="rfm-brand" href={homeHref}>
            <Logo />
            <span className="rfm-brand__name">RFM</span>
            <span className="rfm-brand__sub">Remote File Manager</span>
          </a>

          <nav className="rfm-nav__links" aria-label="RFM">
            <a
              href={featuresHref}
              aria-current={page === 'features' ? 'page' : undefined}
            >
              {c.nav.features}
            </a>
            <a
              className="rfm-nav__changelog"
              href={RFM_CHANGELOG}
              target="_blank"
              rel="noreferrer noopener"
            >
              {c.nav.changelog}
              <ArrowUpRightIcon />
            </a>
            <a
              className="rfm-nav__github"
              href={RFM_REPO}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={c.nav.githubLabel}
            >
              <GitHubIcon />
              <span>{c.nav.github}</span>
            </a>
          </nav>

          <div className="rfm-nav__actions">
            <a className="rfm-nav__lang" href={langHref} aria-label={c.nav.langLabel}>
              {c.nav.lang}
            </a>
            <a className="rfm-btn rfm-btn--secondary rfm-btn--sm" href={downloadHref}>
              {c.nav.download}
            </a>
          </div>
        </div>
      </header>

      <main id="main">{children}</main>

      <footer className="rfm-footer">
        <div className="rfm-wrap rfm-footer__inner">
          <div className="rfm-footer__brand">
            <Logo size={20} />
            <span>{c.footer.tagline}</span>
          </div>
          <nav className="rfm-footer__links" aria-label="RFM links">
            <a href={featuresHref}>{c.nav.features}</a>
            <a href={RFM_REPO} target="_blank" rel="noreferrer noopener">
              {c.footer.github}
            </a>
            <a href={RFM_RELEASES} target="_blank" rel="noreferrer noopener">
              {c.footer.releases}
            </a>
            <a href={RFM_CHANGELOG} target="_blank" rel="noreferrer noopener">
              {c.footer.changelog}
            </a>
            <a href={RFM_LICENSE} target="_blank" rel="noreferrer noopener">
              {c.footer.license}
            </a>
            <a href={RFM_DISCLAIMER} target="_blank" rel="noreferrer noopener">
              {c.footer.usage}
            </a>
          </nav>
          <p className="rfm-footer__copy">
            {c.footer.copy} ·{' '}
            <a href="https://www.yuuine.cn">{c.footer.site}</a> ·{' '}
            <a href={langHref} aria-label={c.nav.langLabel}>
              {c.nav.lang}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
