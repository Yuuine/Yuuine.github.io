import RfmScreenshot from './RfmScreenshot';
import RfmShell from './RfmShell';
import RfmVersionLine from './RfmVersionLine';
import { rfmCopy, type RfmLocale } from './copy';
import { ArrowRightIcon, ArrowUpRightIcon, DownloadIcon } from './icons';
import {
  RFM_DOWNLOAD_INSTALLER,
  RFM_DOWNLOAD_PORTABLE,
  RFM_LICENSE,
  RFM_REPO,
} from './links';

export default function RfmView({ locale }: { locale: RfmLocale }) {
  const c = rfmCopy[locale];
  const featuresHref = locale === 'zh' ? '/rfm/features/' : '/rfm/en/features/';

  return (
    <RfmShell locale={locale} page="home">
      <section id="download" className="rfm-hero">
        <div className="rfm-wrap rfm-hero__inner">
          <h1 className="rfm-hero__title">{c.hero.title}</h1>
          <p className="rfm-hero__subtitle">{c.hero.subtitle}</p>
          <p className="rfm-hero__lead">{c.hero.lead}</p>

          <div className="rfm-hero__cta">
            <a className="rfm-btn rfm-btn--primary rfm-btn--lg" href={RFM_DOWNLOAD_PORTABLE}>
              <DownloadIcon />
              <span>{c.hero.portableBtn}</span>
              <span className="rfm-btn__file">{c.hero.portableFile}</span>
            </a>
            <a className="rfm-btn rfm-btn--secondary rfm-btn--lg" href={RFM_DOWNLOAD_INSTALLER}>
              <DownloadIcon />
              <span>{c.hero.installerBtn}</span>
              <span className="rfm-btn__file">{c.hero.installerFile}</span>
            </a>
          </div>

          <RfmVersionLine locale={locale} />

          <p className="rfm-hero__links">
            <a className="rfm-quiet-link" href={featuresHref}>
              {c.hero.featuresLink}
              <ArrowRightIcon />
            </a>
            <a
              className="rfm-quiet-link"
              href={RFM_REPO}
              target="_blank"
              rel="noreferrer noopener"
            >
              {c.hero.sourceLink}
              <ArrowUpRightIcon />
            </a>
            <a
              className="rfm-quiet-link"
              href={RFM_LICENSE}
              target="_blank"
              rel="noreferrer noopener"
            >
              {c.hero.licenseLink}
              <ArrowUpRightIcon />
            </a>
          </p>
        </div>

        <div className="rfm-wrap rfm-hero__shot">
          <RfmScreenshot
            src="/rfm/main-window.png"
            alt={c.hero.shotAlt}
            zoomLabel={c.hero.zoom}
            closeLabel={c.hero.closeImage}
          />
        </div>
      </section>
    </RfmShell>
  );
}
