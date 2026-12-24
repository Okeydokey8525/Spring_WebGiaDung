import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/layout/breadcrumb';
import { Container } from '@/components/ui';
import { ArticleCards } from '@/features/articles/components/article-cards';
import { fetchArticles } from '@/features/articles/data/public-articles';
import { newsHref } from '@/features/articles/model/article';

export const metadata: Metadata = {
  title: 'Tin tức và mẹo dùng đồ trong nhà',
};

const PAGE_SIZE = 12;
const linkStyle =
  'inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-bold text-[var(--color-brand)] underline underline-offset-4 focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]';

interface NewsPageProps {
  searchParams: Promise<{ tag?: string | string[]; page?: string | string[] }>;
}

const one = (value?: string | string[]) =>
  Array.isArray(value) ? value[0] : value;

export default async function NewsPage({ searchParams }: NewsPageProps) {
  const query = await searchParams;
  const tag = one(query.tag)?.trim().slice(0, 50) || undefined;
  const page = Math.min(Math.max(1, Number(one(query.page)) || 1), 1000) - 1;
  const result = await fetchArticles({
    tag,
    page: Math.floor(page),
    size: PAGE_SIZE,
  });

  return (
    <Container className="pb-12 pt-1.5 lg:pb-16 lg:pt-4">
      <Breadcrumb links={[{ href: '/', label: 'Trang chủ' }]} />
      <h1 className="mb-6 text-balance break-words font-editorial text-[34px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-[50px]">
        {tag ? `Bài về #${tag}` : 'Tin tức'}
      </h1>
      {tag && (
        <p className="-mt-3 mb-5">
          <Link href={newsHref()} className={linkStyle}>
            Xem tất cả các bài
          </Link>
        </p>
      )}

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
            <Link href={newsHref(tag, page - 1)} className={linkStyle}>
              Bài mới hơn
            </Link>
          )}
          {page + 1 < result.totalPages && (
            <Link href={newsHref(tag, page + 1)} className={linkStyle}>
              Bài cũ hơn
            </Link>
          )}
        </nav>
      )}
    </Container>
  );
}
