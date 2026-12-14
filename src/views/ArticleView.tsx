import Link from 'next/link';
import 'katex/dist/katex.min.css';
import ArticleToc from '@/components/ArticleToc';
import BackToTop from '@/components/BackToTop';
import DiagramZoom from '@/components/DiagramZoom';
import JsonLd from '@/components/JsonLd';
import { getRelatedArticles } from '@/lib/articles';
import { getReadingOrder } from '@/lib/docs';
import { formatDate } from '@/lib/format';
import { DEFAULT_LOCALE, getDictionary, localeHref, type Locale } from '@/lib/i18n';
import { resolveArticle, type ResolvedArticle } from '@/lib/localize';
import { renderMarkdown } from '@/lib/markdown';
import { blogPostingSchema } from '@/lib/schema';

/**
 * 文章页。
 *
 * 中文是唯一权威原文；非中文可能是译文（机翻或人工校对），也可能没有译文而回退到中文。
 * 三种状态在这里各给一条提示，正文、标题、JSON-LD 都取解析后的结果。
 */
export default async function ArticleView({
  article,
  locale,
}: {
  article: ResolvedArticle;
  locale: Locale;
}) {
  const dict = getDictionary(locale);
  const { html, toc } = await renderMarkdown(article.body);
  const order = await getReadingOrder(locale);
  const related = (await getRelatedArticles(article)).map((item) => resolveArticle(item, locale));

  /**
   * 上下篇按左栏的阅读顺序走，不按时间轴。
   *
   * 左栏是"新 → 旧"自上而下、分类依次排开，索引页也是这个次序，所以"下一篇"就是
   * 往下数的那一篇 —— 走到本分类末尾自然进入下一分类的第一篇。按时间轴接的话，
   * 侧栏在上、按钮却指向另一个分类，同一页里指了两个方向。
   */
  const at = order.findIndex((entry) => entry.href === localeHref(locale, article.permalink));
  const previous = at > 0 ? order[at - 1] : undefined;
  const next = at >= 0 ? order[at + 1] : undefined;

  const chineseLang = article.fallback ? DEFAULT_LOCALE : undefined;
  const translated = locale !== DEFAULT_LOCALE && !article.fallback;

  return (
    <article className={`article${toc.length ? ' article--with-toc' : ''}`}>
      <JsonLd data={blogPostingSchema(article, locale)} />
      {/* 目录在 DOM 里排在正文前，键盘用户不必先翻完整篇才够得着它 */}
      {toc.length > 0 && (
        <ArticleToc
          items={toc}
          label={dict.article.toc}
          collapseLabel={dict.article.tocCollapse}
          expandLabel={dict.article.tocExpand}
        />
      )}

      <div className="article__main">
        <header className="article__header">
          <div className="article__meta">
            <time dateTime={article.date}>{formatDate(article.date)}</time>
            <span className="card__dot" />
            <span>{dict.common.minutes(article.minutes)}</span>
            <span className="card__dot" />
            {article.categories.map((c, i) => (
              <span key={c}>
                {i > 0 && ' / '}
                {/* 分类是主题入口：指向分类页，让每篇文章都有一条来自主题页的入站内链 */}
                <Link href={localeHref(locale, `/category/${c}/`)}>{dict.categories[c] ?? c}</Link>
              </span>
            ))}
          </div>
          <h1 className="article__title" lang={chineseLang}>
            {article.title}
          </h1>
          {article.description && (
            <p className="article__desc" lang={chineseLang}>
              {article.description}
            </p>
          )}

          {article.tags.length > 0 && (
            <ul className="article__tags">
              {article.tags.map((t) => (
                <li key={t}>#{t}</li>
              ))}
            </ul>
          )}

          {/* 机翻：给出来源与原文入口。reviewed 后这里不再出现 */}
          {translated && article.machine && (
            <aside className="article__notice article__notice--machine">
              {/* 短标和提示正文要处在同一个行盒里；拆成两个 flex 子项时，
                  窄屏下正文整段换行，短标会孤零零留在上一行 */}
              <p>
                <span className="article__notice__tag">{dict.article.machineShort}</span>{' '}
                {dict.article.machineNotice}
              </p>
              <p>
                <Link href={localeHref(DEFAULT_LOCALE, article.permalink)}>
                  {dict.article.viewOriginal}
                </Link>
                {article.translatedAt && (
                  <>
                    {' · '}
                    {dict.article.translatedAt} {formatDate(article.translatedAt)}
                  </>
                )}
              </p>
            </aside>
          )}

          {/* 人工校对的译文：不挂机翻标，但保留回原文的出口 */}
          {translated && !article.machine && (
            <p className="article__translation-source">
              {dict.article.translatedFrom}{' '}
              <Link href={localeHref(DEFAULT_LOCALE, article.permalink)}>
                {dict.article.viewOriginal}
              </Link>
            </p>
          )}

          {/* 没有译文：正文仍是中文，提示读者这一点 */}
          {locale !== DEFAULT_LOCALE && article.fallback && dict.article.translationNotice && (
            <p className="article__notice article__notice--fallback">
              {dict.article.translationNotice}
            </p>
          )}

          {/* 译文基于的原文版本已变化：仍可读，但不能假装是最新的 */}
          {article.stale && (
            <p className="article__notice article__notice--stale">{dict.article.staleNotice}</p>
          )}
        </header>

        <div
          className="prose"
          lang={article.fallback ? DEFAULT_LOCALE : locale}
          dangerouslySetInnerHTML={{ __html: html }}
        />

        <DiagramZoom labels={dict.article.diagram} />

        <p className="article__updated">
          {dict.article.updated}{' '}
          <time dateTime={article.updated}>{formatDate(article.updated)}</time>
        </p>

        {/* 相关文章按共享标签自动算，不加 front-matter 字段，也不用人工维护 */}
        {related.length > 0 && (
          <aside className="article__related">
            <h2 className="article__related-title">{dict.article.related}</h2>
            <ul>
              {related.map((item) => (
                <li key={item.permalink}>
                  <Link
                    href={localeHref(locale, item.permalink)}
                    lang={item.fallback ? DEFAULT_LOCALE : undefined}
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}

        <nav className="article__nav" aria-label={dict.article.navAria}>
          {previous ? (
            <Link href={previous.href} className="article__nav-item">
              <span className="article__nav-label">{dict.article.prev}</span>
              <span
                className="article__nav-title"
                lang={previous.fallback ? DEFAULT_LOCALE : undefined}
              >
                {previous.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={next.href} className="article__nav-item article__nav-item--next">
              <span className="article__nav-label">{dict.article.next}</span>
              <span
                className="article__nav-title"
                lang={next.fallback ? DEFAULT_LOCALE : undefined}
              >
                {next.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
        </nav>

        <BackToTop label={dict.article.backToTop} />
      </div>
    </article>
  );
}
