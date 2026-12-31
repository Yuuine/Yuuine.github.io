import SnowToggle from '@/components/SnowToggle';
import RfmThemeToggle from './RfmThemeToggle';
import { rfmCopy, type RfmLocale } from './copy';
import { ArrowUpRightIcon, GitHubIcon } from './icons';
import { RFM_CHANGELOG, RFM_REPO } from './links';

function Logo() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/rfm/app-icon.svg" alt="" width={24} height={24} aria-hidden="true" />
  );
}

/**
 * RFM 微站统一顶栏（悬浮玻璃条）：
 * 首页 /rfm/ 与功能页 /rfm/features/ 共用同一份结构，只按 `page` 切换当前页标记。
 * `menu` 是可选插槽（文档页在窄屏下放左侧目录抽屉的开关按钮），渲染在品牌之前。
 * 样式在 src/styles/pages/rfm-topbar.css，由各 RFM 路由的 layout 引入。
 */
export default function RfmTopbar({
  locale,
  page,
  menu,
}: {
  locale: RfmLocale;
  page: 'home' | 'features';
  menu?: React.ReactNode;
}) {
  const c = rfmCopy[locale];
  const homeHref = locale === 'zh' ? '/rfm/' : '/rfm/en/';
  const featuresHref = locale === 'zh' ? '/rfm/features/' : '/rfm/en/features/';
  const langHref =
    page === 'features'
      ? locale === 'zh'
        ? '/rfm/en/features/'
        : '/rfm/features/'
      : locale === 'zh'
        ? '/rfm/en/'
        : '/rfm/';

  return (
    <header className="rfm-topbar">
      <div className="rfm-topbar__inner">
        {menu}
        <a className="rfm-topbar__brand" href={homeHref}>
          <Logo />
          <span className="rfm-topbar__name">RFM</span>
          <span className="rfm-topbar__sep" aria-hidden="true" />
          <span className="rfm-topbar__sub">Remote File Manager</span>
        </a>

        <nav className="rfm-topbar__nav" aria-label="RFM">
          <a href={homeHref} aria-current={page === 'home' ? 'page' : undefined}>
            {c.nav.overview}
          </a>
          <a href={featuresHref} aria-current={page === 'features' ? 'page' : undefined}>
            {c.nav.features}
          </a>
          <a
            className="rfm-topbar__ext"
            href={RFM_CHANGELOG}
            target="_blank"
            rel="noreferrer noopener"
          >
            {c.nav.changelog}
            <ArrowUpRightIcon />
          </a>
        </nav>

        <div className="rfm-topbar__actions">
          <a
            className="rfm-topbar__ghost"
            href={langHref}
            hrefLang={locale === 'zh' ? 'en' : 'zh-CN'}
            aria-label={c.nav.langLabel}
          >
            {c.nav.lang}
          </a>
          <a
            className="rfm-topbar__ghost rfm-topbar__gh"
            href={RFM_REPO}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={c.nav.githubLabel}
          >
            <GitHubIcon />
            <span className="rfm-topbar__gh-label">{c.nav.github}</span>
          </a>
          <SnowToggle
            className="rfm-topbar__ghost rfm-topbar__ghost--btn rfm-topbar__snow"
            label={c.nav.snowLabel}
          />
          <RfmThemeToggle label={c.nav.themeLabel} />
        </div>
      </div>
    </header>
  );
}
