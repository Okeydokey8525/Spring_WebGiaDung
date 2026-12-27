import React, { cache } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/layout/breadcrumb';
import { JsonLd } from '@/components/seo/json-ld';
import { Container } from '@/components/ui';
import { ArticleCards } from '@/features/articles/components/article-cards';
import { ArticleText } from '@/features/articles/components/article-text';
import { CountReading } from '@/features/articles/components/count-reading';
import { fetchArticle } from '@/features/articles/data/public-articles';
import { newsHref, TOPICS } from '@/features/articles/model/article';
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
      <article className="max-w-[68ch]">
        <h1 className="text-balance break-words font-editorial text-[34px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-[50px]">
          {article.title}
        </h1>
        <p className="mt-2 text-[15px] text-[var(--color-muted)]">
          <time dateTime={article.publishedOn}>
            {dayName(article.publishedOn)}
          </time>
        </p>
        {article.coverImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={pictureAt(article.coverImageUrl, 1200)}
            alt=""
            width={1200}
            height={675}
            className="mt-5 aspect-video w-full rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] object-cover"
          />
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
      </article>

      <ProductRow title="Món trong bài" products={products} />

      {others.length > 0 && (
        <section className="mt-12 lg:mt-16">
          <h2 className="mb-4 font-editorial text-[29px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-4xl">
            Bài khác
          </h2>
          <ArticleCards articles={others} />
        </section>
      )}
    </Container>
  );
}
