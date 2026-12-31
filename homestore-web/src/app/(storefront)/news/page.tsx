import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/layout/breadcrumb';
import { SearchIcon } from '@/components/layout/site-icons';
import { Container } from '@/components/ui';
import { ArticleRows } from '@/features/articles/components/article-rows';
import { NewsFront } from '@/features/articles/components/news-front';
import {
  fetchArticles,
  fetchNews,
  fetchTopArticles,
} from '@/features/articles/data/public-articles';
import {
  type NewsFilter,
  NEWS_VIEW_PERIODS,
  type NewsViewPeriod,
  newsHref,
  topicList,
  TOPICS,
} from '@/features/articles/model/article';
import { pageInfo } from '@/lib/seo';
import { cn } from '@/lib/utils/cn';

export const metadata: Metadata = pageInfo({
  title: 'Tin tức và mẹo dùng đồ trong nhà',
  path: '/news',
});

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2';
const linkStyle = `inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-bold text-[var(--color-brand)] underline underline-offset-4 ${focusRing}`;

type Param = string | string[] | undefined;

interface NewsPageProps {
  searchParams: Promise<Record<'topic' | 'tag' | 'q' | 'page' | 'rank', Param>>;
}

const one = (value: Param) => (Array.isArray(value) ? value[0] : value);
const words = (value: Param, max: number) =>
  one(value)?.trim().slice(0, max) || undefined;

export default async function NewsPage({ searchParams }: NewsPageProps) {
  const query = await searchParams;
  const filter: NewsFilter = {
    topic: topicList.find((known) => known === one(query.topic)),
    tag: words(query.tag, 50),
    q: words(query.q, 100),
  };
  const { topic, tag, q } = filter;
  const page = Math.floor(
    Math.min(Math.max(1, Number(one(query.page)) || 1), 1000) - 1
  );
  const isFront = !topic && !tag && !q && page === 0;
  const rank = NEWS_VIEW_PERIODS.find(({ value }) => value === one(query.rank))?.value ?? 'week';

  return (
    <Container className="pb-12 pt-1.5 lg:pb-16 lg:pt-4">
      <Breadcrumb links={[{ href: '/', label: 'Trang chủ' }]} />
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h1 className="text-balance break-words font-editorial text-[34px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-[50px]">
          {q
            ? `Bài có “${q}”`
            : tag
              ? `Bài về #${tag}`
              : topic
                ? TOPICS[topic]
                : 'Tin tức'}
        </h1>
        <form action="/news" role="search" className="flex w-full sm:w-96">
          <input
            key={q}
            type="search"
            name="q"
            required
            maxLength={100}
            defaultValue={q}
            aria-label="Tìm bài viết"
            placeholder="Tìm bài viết"
            className={`min-h-[50px] min-w-0 flex-1 rounded-l-[var(--radius-control)] border-2 border-r-0 border-[var(--color-brand)] bg-white px-4 text-[17px] placeholder:text-[var(--color-muted)] ${focusRing}`}
          />
          <button
            type="submit"
            aria-label="Tìm bài"
            className={`grid min-h-[50px] w-14 shrink-0 place-items-center rounded-r-[var(--radius-control)] bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-hover)] ${focusRing}`}
          >
            <SearchIcon className="h-6 w-6" />
          </button>
        </form>
      </div>
      <nav aria-label="Chuyên mục" className="mb-9 mt-5">
        <ul className="flex flex-wrap gap-2">
          {[undefined, ...topicList].map((choice) => {
            const isCurrent = !tag && !q && choice === topic;
            return (
              <li key={choice ?? 'tat-ca'}>
                <Link
                  href={newsHref({ topic: choice })}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-12 items-center rounded-[var(--radius-control)] px-4 font-medium',
                    focusRing,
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

      {isFront ? <Front rank={rank} /> : <Found filter={filter} page={page} />}
    </Container>
  );
}

const Failed = () => (
  <p className="text-lg">Chưa tải được tin. Mở lại trang sau ít phút.</p>
);

async function Front({ rank }: { rank: NewsViewPeriod }) {
  const [news, ranked] = await Promise.all([fetchNews(), fetchTopArticles(rank)]);
  if (!news) return <Failed />;
  if (news.featured.length === 0 && news.latest.length === 0)
    return (
      <p className="text-lg">
        Chưa có bài nào.{' '}
        <Link href="/products" className={linkStyle}>
          Xem các món trong shop
        </Link>
      </p>
    );
  return (
    <NewsFront
      news={news}
      ranked={ranked}
      rank={rank}
      pages={<Pages filter={{}} page={0} total={news.totalPages} />}
    />
  );
}

async function Found({ filter, page }: { filter: NewsFilter; page: number }) {
  const result = await fetchArticles({ ...filter, page });
  if (!result) return <Failed />;
  if (result.items.length === 0)
    return (
      <p className="text-lg">
        {page > 0
          ? 'Hết bài rồi. '
          : filter.q
            ? 'Chưa có bài nào nói về từ này. '
            : 'Chưa có bài nào ở đây. '}
        <Link href="/news" className={linkStyle}>
          Xem mọi bài
        </Link>
      </p>
    );
  return (
    <div className="max-w-4xl">
      <ArticleRows articles={result.items} />
      <Pages filter={filter} page={page} total={result.totalPages} />
    </div>
  );
}

/** Trang đầu, trang cuối và các trang sát bên trang đang xem. */
function Pages({
  filter,
  page,
  total,
}: {
  filter: NewsFilter;
  page: number;
  total: number;
}) {
  if (total < 2) return null;
  const shown = Array.from({ length: total }, (_, index) => index).filter(
    (index) => index === 0 || index === total - 1 || Math.abs(index - page) <= 1
  );
  return (
    <nav aria-label="Trang tin" className="mt-7">
      <ul className="flex flex-wrap items-center gap-2">
        {shown.map((index, at) => (
          <React.Fragment key={index}>
            {at > 0 && index - shown[at - 1] > 1 && (
              <li aria-hidden="true">…</li>
            )}
            <li>
              <Link
                href={newsHref({ ...filter, page: index })}
                aria-label={`Trang ${index + 1}`}
                aria-current={index === page ? 'page' : undefined}
                className={cn(
                  'grid h-12 min-w-12 place-items-center rounded-[var(--radius-control)] px-3 font-bold',
                  focusRing,
                  index === page
                    ? 'bg-[var(--color-brand)] text-white'
                    : 'bg-[var(--color-brand-soft)] hover:bg-[var(--color-sun)]'
                )}
              >
                {index + 1}
              </Link>
            </li>
          </React.Fragment>
        ))}
      </ul>
    </nav>
  );
}
