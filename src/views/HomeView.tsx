import Link from 'next/link';
import ArticleCard from '@/components/ArticleCard';
import { getDictionary, localeHref, type Locale } from '@/lib/i18n';
import { getLocalizedArticles } from '@/lib/localize';
import Hero from './home/Hero';

export default async function HomeView({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const articles = await getLocalizedArticles(locale);
  const featured = articles.slice(0, 4);

  return (
    <>
      <Hero />

      <div className="container">
        <section className="section">
          <div className="section-title">
            <div>
              <p className="eyebrow">{dict.home.eyebrow}</p>
              <h2>{dict.home.recent}</h2>
            </div>
            <Link className="section-title__more" href={localeHref(locale, '/articles/')}>
              {dict.home.all(articles.length)}
            </Link>
          </div>

          <ul className="card-grid">
            {featured.map((a) => {
              const badge = a.machine
                ? { kind: 'machine' as const, label: dict.article.machineShort }
                : a.fallback
                  ? { kind: 'fallback' as const, label: dict.article.chineseOnlyShort }
                  : undefined;

              return (
                <ArticleCard
                  key={a.permalink}
                  article={a}
                  locale={locale}
                  minutesLabel={dict.common.minutes(a.minutes)}
                  categoryLabels={dict.categories}
                  badge={badge}
                />
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
