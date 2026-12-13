import Link from 'next/link';
import type { ResolvedArticle } from '@/lib/localize';
import { formatDate } from '@/lib/format';
import { DEFAULT_LOCALE, localeHref, type Locale } from '@/lib/i18n';
import TranslationBadge from './TranslationBadge';

/** 文章卡片，文章列表与分类页共用同一份，避免两处各写一遍后走样 */
export default function ArticleCard({
  article,
  locale,
  minutesLabel,
  categoryLabels,
  badge,
}: {
  article: ResolvedArticle;
  locale: Locale;
  minutesLabel: string;
  categoryLabels: Record<string, string>;
  badge?: { kind: 'machine' | 'fallback'; label: string };
}) {
  return (
    <li>
      <Link className="card" href={localeHref(locale, article.permalink)}>
        <div className="card__meta">
          <time dateTime={article.date}>{formatDate(article.date)}</time>
          <span className="card__dot" />
          <span>{article.categories.map((c) => categoryLabels[c] ?? c).join(' / ')}</span>
          {badge && <TranslationBadge kind={badge.kind} label={badge.label} />}
        </div>
        <h3 className="card__title" lang={article.fallback ? DEFAULT_LOCALE : undefined}>
          {article.title}
        </h3>
        <p className="card__desc">{article.description}</p>
        <div className="card__foot">
          <span>{minutesLabel}</span>
          <span className="card__tags">{article.tags.slice(0, 3).join(' · ')}</span>
        </div>
      </Link>
    </li>
  );
}
