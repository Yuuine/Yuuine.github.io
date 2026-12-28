import ProjectCover from '@/components/ProjectCover';
import { getDictionary, type Locale } from '@/lib/i18n';
import { getLocalizedProjects } from '@/lib/localize';

function ProjectStack({ stack }: { stack: string[] }) {
  return (
    <div className="project__stack-group">
      <ul className="project__stack">
        {stack.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </div>
  );
}

/** 站内落地页按当前语言切换地址；外链原样返回 */
function localizedLink(link: string | undefined, locale: Locale): string | undefined {
  if (link === '/rfm/' && locale === 'en') return '/rfm/en/';
  return link;
}

function ProjectLinks({
  repo,
  link,
  liveLabel,
  repoLabel,
}: {
  repo?: string;
  link?: string;
  liveLabel: string;
  repoLabel: string;
}) {
  if (!repo && !link) return null;
  const internal = link?.startsWith('/');

  return (
    <div className="project__links">
      {link && (
        <a
          href={link}
          {...(internal ? {} : { target: '_blank', rel: 'noreferrer noopener' })}
        >
          {liveLabel}
        </a>
      )}
      {repo && (
        <a href={repo} target="_blank" rel="noreferrer noopener">
          {repoLabel}
        </a>
      )}
    </div>
  );
}

export default function ProjectsView({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const sorted = [...getLocalizedProjects(locale)].sort((a, b) =>
    b.year.localeCompare(a.year),
  );
  const featured = sorted.filter((p) => p.featured);
  const regular = sorted.filter((p) => !p.featured);

  return (
    <div className="projects">
      <header className="page-head projects__head">
        {/* 小标签就是这一页的标题。原先它下面还压着一个大号「项目」，两者说的是同一件事 */}
        <h1 className="eyebrow">{dict.projects.eyebrow}</h1>
      </header>

      {sorted.length === 0 ? (
        <p className="lead" style={{ paddingBottom: 'var(--sp-8)' }}>
          {dict.projects.empty}
        </p>
      ) : (
        <ul className="project-list">
          {featured.map((p) => (
            <li
              key={p.name}
              className={`project project--featured${p.cover ? ' project--media' : ''}`}
            >
              {p.cover && (
                <ProjectCover
                  src={p.cover}
                  alt={p.coverAlt ?? p.name}
                  zoomLabel={dict.projects.zoom}
                />
              )}

              <div className="project__body">
                <div className="project__top">
                  <span className="project__year">{p.year}</span>
                </div>

                <h2 className="project__name">{p.name}</h2>
                <p className="project__summary">{p.summary}</p>
                {p.detail && <p className="project__detail">{p.detail}</p>}

                <ProjectStack stack={p.stack} />
                <ProjectLinks
                  repo={p.repo} link={localizedLink(p.link, locale)}
                  liveLabel={dict.projects.live}
                  repoLabel={dict.projects.repo}
                />
              </div>
            </li>
          ))}

          {regular.map((p) => {
            const content = (
              <>
                <div className="project__head">
                  <h2 className="project__name">{p.name}</h2>
                  <span className="project__year">{p.year}</span>
                </div>

                <p className="project__summary">{p.summary}</p>
                {p.detail && <p className="project__detail">{p.detail}</p>}

                <ProjectStack stack={p.stack} />
                <ProjectLinks
                  repo={p.repo} link={localizedLink(p.link, locale)}
                  liveLabel={dict.projects.live}
                  repoLabel={dict.projects.repo}
                />
              </>
            );

            return (
              <li key={p.name} className={`project${p.cover ? ' project--media' : ''}`}>
                {p.cover && (
                  <ProjectCover
                    src={p.cover}
                    alt={p.coverAlt ?? p.name}
                    zoomLabel={dict.projects.zoom}
                  />
                )}
                {p.cover ? <div className="project__body">{content}</div> : content}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
