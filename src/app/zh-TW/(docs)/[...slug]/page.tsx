import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ArticleView from '@/views/ArticleView';
import { getAllArticles } from '@/lib/articles';
import { getLocalizedArticleBySlug } from '@/lib/localize';
import { buildMetadata } from '@/lib/seo';

const locale = 'zh-TW' as const;

interface Props {
  params: Promise<{ slug: string[] }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const articles = await getAllArticles();
  return articles.map((a) => ({ slug: a.slug.split('/') }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getLocalizedArticleBySlug(slug.join('/'), locale);
  if (!article) return {};

  return buildMetadata({
    path: article.permalink,
    locale,
    title: article.title,
    description: article.description,
    type: 'article',
    publishedTime: article.date,
    tags: article.tags,
    availableLocales: article.seoLocales,
  });
}

export default async function ZhTwArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getLocalizedArticleBySlug(slug.join('/'), locale);
  if (!article) notFound();

  return <ArticleView article={article} locale={locale} />;
}
