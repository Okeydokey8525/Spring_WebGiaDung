import React, { cache, Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/layout/breadcrumb';
import { JsonLd } from '@/components/seo/json-ld';
import { Container } from '@/components/ui';
import { ArticleText } from '@/features/articles/components/article-text';
import { CountReading } from '@/features/articles/components/count-reading';
import {
  Mentioned,
  Popular,
  RelatedStories,
} from '@/features/articles/components/news-front';
import {
  fetchArticle,
  fetchTopArticles,
} from '@/features/articles/data/public-articles';
import {
  articleOutline,
  type ArticleSummary,
  newsHref,
  TOPICS,
} from '@/features/articles/model/article';
import { ProductRow } from '@/features/product-detail/components/product-row';
import { SHOP_NAME } from '@/lib/config/shop';
import { dayName } from '@/lib/format-date';
import { pictureAt, pictureToShare } from '@/lib/picture-size';
import { absoluteUrl, pageInfo } from '@/lib/seo';

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

const getArticle = cache(fetchArticle);

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const found = await getArticle((await params).slug);
  if (!found) return { title: 'Không tìm thấy bài' };
  const { title, summary, slug, coverImageUrl } = found.article;
  return pageInfo({
    title,
    description: summary,
    path: `/news/${slug}`,
    picture: coverImageUrl && pictureToShare(coverImageUrl),
    type: 'article',
  });
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const found = await getArticle((await params).slug);
  if (!found) notFound();
  const { article, body, products, others } = found;
  const outline = articleOutline(body);

  return (
    <Container className="pb-12 pt-1.5 lg:pb-16 lg:pt-4">
      <Breadcrumb
        links={[
          { href: '/', label: 'Trang chủ' },
          { href: '/news', label: 'Tin tức' },
          {
            href: newsHref({ topic: article.topic }),
            label: TOPICS[article.topic],
          },
        ]}
      />
      <JsonLd
        data={{
          '@type': 'Article',
          headline: article.title,
          description: article.summary,
          datePublished: article.publishedOn,
          url: absoluteUrl(`/news/${article.slug}`),
          author: { '@type': 'Organization', name: SHOP_NAME },
          ...(article.coverImageUrl && {
            image: absoluteUrl(pictureToShare(article.coverImageUrl)),
          }),
        }}
      />
      <CountReading slug={article.slug} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
        <article className="min-w-0">
          <h1 className="text-balance break-words font-editorial text-[34px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-[50px]">
            {article.title}
          </h1>
          <p className="mt-3 text-[15px] text-[var(--color-muted)]">
            {SHOP_NAME} ·{' '}
            <time dateTime={article.publishedOn}>
              {dayName(article.publishedOn)}
            </time>
          </p>
          {article.coverImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pictureAt(article.coverImageUrl, 1200)}
              srcSet={`${pictureAt(article.coverImageUrl, 600)} 600w, ${pictureAt(article.coverImageUrl, 1200)} 1200w`}
              sizes="(min-width: 1240px) 900px, (min-width: 1024px) 65vw, 100vw"
              fetchPriority="high"
              alt=""
              width={1200}
              height={675}
              className="mt-5 aspect-video w-full rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] object-cover"
            />
          )}
          <div className="mx-auto max-w-[72ch]">
            {outline.length > 0 && (
              <details className="mt-5 rounded-lg border border-[var(--color-border)] bg-white p-3 lg:hidden">
                <summary className="min-h-9 cursor-pointer pt-2 font-semibold">
                  Mục lục
                </summary>
                <ul>
                  {outline.map(({ id, title }) => (
                    <li key={id}>
                      <a
                        href={`#${id}`}
                        className="inline-flex min-h-11 items-center underline"
                      >
                        {title}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <ArticleText body={body} />
            {article.tags.length > 0 && (
              <ul aria-label="Hashtag" className="mt-6 flex flex-wrap gap-2">
                {article.tags.map((tag) => (
                  <li key={tag} className="min-w-0">
                    <Link
                      href={newsHref({ tag })}
                      className="inline-flex min-h-11 items-center break-all rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] px-3.5 font-medium hover:bg-[var(--color-sun)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2"
                    >
                      #{tag}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </article>
        {(outline.length > 0 || products.length > 0) && (
          <aside className="hidden self-start lg:sticky lg:top-28 lg:block lg:max-h-[calc(100dvh-8rem)] lg:space-y-5 lg:overflow-y-auto">
            {outline.length > 0 && (
              <nav
                aria-label="Đọc nhanh"
                className="rounded-xl bg-[var(--color-brand-soft)] p-4"
              >
                <h2 className="font-bold">Đọc nhanh</h2>
                <ol className="mt-2 divide-y divide-[var(--color-border)]">
                  {outline.map(({ id, title }) => (
                    <li key={id}>
                      <a
                        href={`#${id}`}
                        className="inline-flex min-h-11 items-center py-2 text-sm font-medium hover:underline"
                      >
                        {title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            {products.length > 0 && (
              <Mentioned products={products.slice(0, 3)} />
            )}
          </aside>
        )}
      </div>

      <ProductRow title="Món trong bài" products={products} />

      <Suspense><RelatedCoverage exclude={article.slug} others={others} /></Suspense>
    </Container>
  );
}

async function RelatedCoverage({ exclude, others }: { exclude: string; others: ArticleSummary[] }) {
  const popular = (await fetchTopArticles('month'))?.filter(({ slug }) => slug !== exclude).slice(0, 5) ?? [];
  if (others.length === 0 && popular.length === 0) return null;
  return (
    <div className="mt-12 grid gap-8 border-t border-[var(--color-border)] pt-6 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
      {others.length > 0 && <section>
        <h2 className="mb-4 font-editorial text-[29px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-4xl">
          Bài liên quan
        </h2>
        <RelatedStories articles={others} />
      </section>}
      {popular.length > 0 && <Popular articles={popular} />}
    </div>
  );
}
