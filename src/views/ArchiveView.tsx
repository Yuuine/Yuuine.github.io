import Link from 'next/link';
import TranslationBadge from '@/components/TranslationBadge';
import { formatDate, formatYear } from '@/lib/format';
import { DEFAULT_LOCALE, getDictionary, localeHref, type Locale } from '@/lib/i18n';
import { getLocalizedArticles, type ResolvedArticle } from '@/lib/localize';

/**
 * 归档页：按发布年份分组，年份内保持时间倒序。
 *
 * 与文章索引的差别只有分组维度 —— 索引按主题分类，归档按时间。两者都只是
 * 视图，不改变任何文章的 URL，也不参与分类。
 */
export default async function ArchiveView({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const articles = await getLocalizedArticles(locale);

  // 文章已按时间倒序，Map 的插入顺序自然就是年份倒序
  const byYear = new Map<string, ResolvedArticle[]>();
  for (const article of articles) {
    const year = formatYear(article.date);
    const entries = byYear.get(year) ?? [];
    entries.push(article);
    byYear.set(year, entries);
  }

  return (
    <div className="doc-body">
      <header className="page-head">
        {/* 小标题已经说明了这是归档页，不再叠一个展示级 h1；h1 留给读屏和爬虫 */}
        <h1 className="visually-hidden">{dict.archive.title}</h1>
        <p className="eyebrow">{dict.archive.eyebrow}</p>
      </header>

      {[...byYear.entries()].map(([year, entries]) => (
        <section className="doc-section" key={year}>
          <h2 className="doc-section__title">
            {year}
            <span className="doc-section__count">{dict.archive.count(entries.length)}</span>
          </h2>
          <ul className="doc-list">
            {entries.map((article) => (
              <li key={article.permalink}>
                <Link className="doc-list__link" href={localeHref(locale, article.permalink)}>
                  <span
                    className="doc-list__title"
                    lang={article.fallback ? DEFAULT_LOCALE : undefined}
                  >
                    {article.title}
                    {article.machine && (
                      <TranslationBadge kind="machine" label={dict.article.machineShort} />
                    )}
                    {article.fallback && (
                      <TranslationBadge kind="fallback" label={dict.article.chineseOnlyShort} />
                    )}
                  </span>
                  <time className="doc-list__date" dateTime={article.date}>
                    {formatDate(article.date)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
