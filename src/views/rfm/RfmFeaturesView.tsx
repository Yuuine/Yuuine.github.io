import RfmFeaturesToc from './RfmFeaturesToc';
import RfmShell from './RfmShell';
import RfmVersionBadge from './RfmVersionBadge';
import { rfmCopy, type RfmLocale } from './copy';
import { ArrowUpRightIcon, DownloadIcon, PlusIcon } from './icons';
import {
  RFM_CHANGELOG,
  RFM_DISCLAIMER,
  RFM_DOWNLOAD_INSTALLER,
  RFM_DOWNLOAD_PORTABLE,
  RFM_LICENSE,
  RFM_RELEASES,
  RFM_REPO,
} from './links';

/** RFM 功能介绍页（独立路径 /rfm/features/ 与 /rfm/en/features/）。 */
export default function RfmFeaturesView({ locale }: { locale: RfmLocale }) {
  const c = rfmCopy[locale];
  const d = c.featureDetail;
  const homeHref = locale === 'zh' ? '/rfm/' : '/rfm/en/';

  const tocItems = [
    ...d.sections.map((section) => ({ id: section.id, title: section.title })),
    { id: 'more', title: d.moreTitle },
    { id: 'faq', title: d.faqTitle },
  ];

  return (
    <RfmShell locale={locale} page="features">
      <section className="rfm-page-head">
        <div className="rfm-wrap">
          <p className="rfm-crumb">
            <a href={homeHref}>RFM</a>
            <span aria-hidden="true"> / </span>
            <span>{d.title}</span>
          </p>
          <h1 className="rfm-page-title">{d.title}</h1>
        </div>
      </section>

      <div className="rfm-wrap rfm-doc">
        <RfmFeaturesToc items={tocItems} tocLabel={d.tocLabel} />

        <div className="rfm-doc__body">
          {d.sections.map((section, index) => (
            <section key={section.id} id={section.id} className="rfm-doc__section">
              <h2>
                <span className="rfm-doc__num">{String(index + 1).padStart(2, '0')}</span>
                {section.title}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.points && (
                <ul className="rfm-doc__points">
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
              {section.related && section.related.length > 0 && (
                <p className="rfm-doc__related">
                  <span className="rfm-doc__related-label">{d.relatedLabel}</span>
                  {section.related.map((item) => (
                    <code key={item}>{item}</code>
                  ))}
                </p>
              )}
            </section>
          ))}

          <section id="more" className="rfm-doc__section">
            <h2>{d.moreTitle}</h2>
            <p>{d.more.join(' · ')}</p>
          </section>

          <section id="faq" className="rfm-doc__section">
            <h2>{d.faqTitle}</h2>
            <div className="rfm-faq__list">
              {d.faq.map((item) => (
                <details key={item.q} className="rfm-faq__item">
                  <summary>
                    <span>{item.q}</span>
                    <span className="rfm-faq__icon">
                      <PlusIcon />
                    </span>
                  </summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </div>

      <div className="rfm-wrap rfm-doc-links">
        <span className="rfm-doc-links__label">{d.relatedLabel}</span>
        <a href={RFM_REPO} target="_blank" rel="noreferrer noopener">
          {c.hero.sourceLink}
          <ArrowUpRightIcon />
        </a>
        <a href={RFM_CHANGELOG} target="_blank" rel="noreferrer noopener">
          {c.footer.changelog}
          <ArrowUpRightIcon />
        </a>
        <a href={RFM_RELEASES} target="_blank" rel="noreferrer noopener">
          {c.footer.releases}
          <ArrowUpRightIcon />
        </a>
        <a href={RFM_LICENSE} target="_blank" rel="noreferrer noopener">
          {c.footer.license}
          <ArrowUpRightIcon />
        </a>
        <a href={RFM_DISCLAIMER} target="_blank" rel="noreferrer noopener">
          {c.footer.usage}
          <ArrowUpRightIcon />
        </a>
      </div>

      <div className="rfm-wrap rfm-doc-cta">
        <div className="rfm-doc-cta__band">
          <p className="rfm-doc-cta__meta">
            <strong>RFM</strong>
            <span className="rfm-mono">
              <RfmVersionBadge />
            </span>
            <span>· {c.hero.platformValue}</span>
          </p>
          <div className="rfm-doc-cta__actions">
            <a className="rfm-btn rfm-btn--primary" href={RFM_DOWNLOAD_PORTABLE}>
              <DownloadIcon />
              <span>{c.hero.portableBtn}</span>
              <span className="rfm-btn__file">{c.hero.portableFile}</span>
            </a>
            <a className="rfm-btn rfm-btn--secondary" href={RFM_DOWNLOAD_INSTALLER}>
              <DownloadIcon />
              <span>{c.hero.installerBtn}</span>
              <span className="rfm-btn__file">{c.hero.installerFile}</span>
            </a>
            <a className="rfm-quiet-link" href={homeHref}>
              {d.back}
            </a>
          </div>
        </div>
      </div>
    </RfmShell>
  );
}
