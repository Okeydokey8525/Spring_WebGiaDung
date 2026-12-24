import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/layout/breadcrumb';
import { Container } from '@/components/ui';
import { ArticleCards } from '@/features/articles/components/article-cards';
import { fetchArticles } from '@/features/articles/data/public-articles';
import { newsHref, topicList, TOPICS } from '@/features/articles/model/article';
import { pageInfo } from '@/lib/seo';
import { cn } from '@/lib/utils/cn';

export const metadata: Metadata = pageInfo({
  title: 'Tin tức và mẹo dùng đồ trong nhà',
  path: '/news',
});

const PAGE_SIZE = 12;
const linkStyle =
  'inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-bold text-[var(--color-brand)] underline underline-offset-4 focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]';

interface NewsPageProps {
  searchParams: Promise<{
    topic?: string | string[];
    tag?: string | string[];
    page?: string | string[];
  }>;
}

const one = (value?: string | string[]) =>
  Array.isArray(value) ? value[0] : value;

export default async function NewsPage({ searchParams }: NewsPageProps) {
  const query = await searchParams;
  const topic = topicList.find((known) => known === one(query.topic));
  const tag = one(query.tag)?.trim().slice(0, 50) || undefined;
  const page = Math.min(Math.max(1, Number(one(query.page)) || 1), 1000) - 1;
  const result = await fetchArticles({
    topic,
    tag,
    page: Math.floor(page),
    size: PAGE_SIZE,
  });

  return (
    <Container className="pb-12 pt-1.5 lg:pb-16 lg:pt-4">
      <Breadcrumb links={[{ href: '/', label: 'Trang chủ' }]} />
      <h1 className="mb-6 text-balance break-words font-editorial text-[34px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-[50px]">
        {tag ? `Bài về #${tag}` : topic ? TOPICS[topic] : 'Tin tức'}
      </h1>
      <nav aria-label="Chuyên mục" className="-mt-2 mb-7">
        <ul className="flex flex-wrap gap-2">
          {[undefined, ...topicList].map((choice) => {
            const isCurrent = !tag && choice === topic;
            return (
              <li key={choice ?? 'tat-ca'}>
                <Link
                  href={newsHref({ topic: choice })}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-12 items-center rounded-[var(--radius-control)] px-4 font-medium focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2',
                    isCurrent
                      ? 'bg-[var(--color-brand)] text-white'
                      : 'bg-[var(--color-brand-soft)] hover:bg-[var(--color-sun)]'
                  )}
                >
                  {choice ? TOPICS[choice] : 'Tất cả'}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {!result ? (
        <p className="text-lg">Chưa tải được tin. Mở lại trang sau ít phút.</p>
      ) : result.items.length === 0 ? (
        <p className="text-lg">
          {page > 0 ? 'Hết bài rồi. ' : 'Chưa có bài nào ở đây. '}
          <Link href="/products" className={linkStyle}>
            Xem các món trong shop
          </Link>
        </p>
      ) : (
        <ArticleCards articles={result.items} headingLevel="h2" />
      )}

      {result && result.totalPages > 1 && (
        <nav aria-label="Trang tin" className="mt-8 flex gap-6">
          {page > 0 && (
            <Link
              href={newsHref({ topic, tag, page: page - 1 })}
              className={linkStyle}
            >
              Bài mới hơn
            </Link>
          )}
          {page + 1 < result.totalPages && (
            <Link
              href={newsHref({ topic, tag, page: page + 1 })}
              className={linkStyle}
            >
              Bài cũ hơn
            </Link>
          )}
        </nav>
      )}
    </Container>
  );
}
