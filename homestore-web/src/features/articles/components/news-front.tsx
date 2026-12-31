import React from 'react';
import Link from 'next/link';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import { GoodsRail } from '@/components/home/goods-rail';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';
import { formatStartingPrice } from '@/lib/format-currency';
import { shortDate } from '@/lib/format-date';
import { pictureAt } from '@/lib/picture-size';
import type { News } from '../data/public-articles';
import { type ArticleSummary, type NewsViewPeriod, NEWS_VIEW_PERIODS, newsHref, TOPICS } from '../model/article';
import { ArticleRows } from './article-rows';

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-4';
const heading =
  'text-balance font-editorial text-[29px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-4xl';
const sideHeading =
  'font-editorial text-[25px] font-extrabold leading-[1.1] text-[var(--color-brand)]';

/** Trang tin khi khách chưa lọc gì. Phần nào máy chủ báo chưa đủ bài thì không hiện. */
export function NewsFront({
  news,
  ranked,
  rank,
  pages,
}: {
  news: News;
  ranked: ArticleSummary[] | null;
  rank: NewsViewPeriod;
  /** Các nút sang trang, đứng ngay dưới danh sách bài mới. */
  pages: React.ReactNode;
}) {
  const { hotTopics, featured, latest, popular, products, blocks } =
    news;

  return (
    <div className="grid grid-cols-1 gap-12 lg:gap-16">
      {hotTopics.length > 0 && (
        <section>
          <h2 className={heading}>Chủ đề nóng</h2>
          <ul className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:none] lg:mx-0 lg:gap-4 lg:px-0">
            {hotTopics.map(({ tag, articles, imageUrl }) => (
              <li
                key={tag}
                className="w-36 shrink-0 snap-start scroll-ml-4 lg:w-auto lg:max-w-52 lg:flex-1"
              >
                <Link
                  href={newsHref({ tag })}
                  className={`group relative block overflow-hidden rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] ${focusRing}`}
                >
                  {imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pictureAt(imageUrl, 600)}
                      alt=""
                      width={600}
                      height={450}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="grid aspect-[4/3] w-full place-items-center font-editorial text-6xl font-extrabold text-[var(--color-brand)]"
                    >
                      #
                    </span>
                  )}
                  <span className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-black/85 to-black/25 px-3 pb-2 pt-5 text-white">
                    <span className="block break-words font-bold leading-snug">
                      #{tag}
                    </span>
                    <span className="block text-[15px]">{articles} bài</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {featured.length > 0 && <Featured articles={featured} />}

      <section id="bai-doc-nhieu" className="scroll-mt-24">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className={heading}>Bài đọc nhiều</h2>
          <nav aria-label="Kỳ xếp hạng tin tức" className="flex flex-wrap gap-2">
            {NEWS_VIEW_PERIODS.map(({ value, label }) => (
              <Link key={value} href={`/news?rank=${value}#bai-doc-nhieu`} aria-current={rank === value ? 'page' : undefined}
                className={`rounded-lg px-3 py-2 font-medium ${rank === value ? 'bg-[var(--color-brand)] text-white' : 'bg-[var(--color-brand-soft)]'}`}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
        {ranked?.length ? <GoodsRail label="Bài đọc nhiều trong kỳ">
          {ranked.map((article) => <ArticleTile key={article.slug} article={article} />)}
        </GoodsRail> : <p>{ranked ? 'Chưa có lượt đọc trong kỳ này.' : 'Chưa tải được xếp hạng.'}</p>}
      </section>

      {latest.length > 0 && (
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section>
            <h2 className={heading}>Tin mới nhất</h2>
            <ArticleRows articles={latest} headingLevel="h3" />
            {pages}
          </section>
          {(products.length > 0 || popular.length > 0) && (
            <aside className="grid grid-cols-1 content-start gap-9 self-start lg:sticky lg:top-28">
              {products.length > 0 && <Mentioned products={products} />}
              {popular.length > 0 && <Popular articles={popular} />}
            </aside>
          )}
        </div>
      )}

      {blocks.map(({ topic, articles }) => (
        <section key={topic}>
          <div className="flex items-end justify-between gap-4">
            <h2 className={heading}>{TOPICS[topic]}</h2>
            <Link
              href={newsHref({ topic })}
              aria-label={`Xem tất cả bài ${TOPICS[topic]}`}
              className={`inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius-control)] font-bold text-[var(--color-brand)] underline underline-offset-4 ${focusRing}`}
            >
              Xem tất cả
            </Link>
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 lg:grid-cols-4 lg:gap-x-5">
            {articles.map((article) => (
              <li key={article.slug} className="min-w-0">
                <ArticleTile article={article} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Một bài lớn, các bài còn lại xếp dọc bên cạnh. */
function Featured({
  articles: [main, ...others],
}: {
  articles: ArticleSummary[];
}) {
  return (
    <section
      aria-label="Bài nổi bật"
      className={
        others.length > 0
          ? 'grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-8'
          : 'max-w-4xl'
      }
    >
      <Link
        href={`/news/${main.slug}`}
        className={`group relative flex flex-col justify-end overflow-hidden rounded-[var(--radius-surface)] bg-[var(--color-brand-hover)] ${focusRing}`}
      >
        <Cover article={main} size={1200} isFirst />
        <div className="bg-[var(--color-brand-hover)] p-4 text-white sm:p-6">
          <p className="text-sm text-white/85">
            {TOPICS[main.topic]} · {shortDate(main.publishedOn)}
          </p>
          <h2 className="mt-2 text-balance break-words text-xl font-bold leading-tight group-hover:underline lg:text-3xl">
            {main.title}
          </h2>
          <p className="mt-2 line-clamp-2 max-w-[68ch] break-words">
            {main.summary}
          </p>
        </div>
      </Link>
      {others.length > 0 && (
        <ul className="grid content-start gap-5 lg:gap-6">
          {others.map((article) => (
            <li key={article.slug}>
              <Link
                href={`/news/${article.slug}`}
                className={`group grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3.5 rounded-[var(--radius-control)] lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-4 ${focusRing}`}
              >
                <Cover article={article} size={600} />
                <span className="min-w-0">
                  <h3 className="line-clamp-3 break-words text-lg font-bold leading-snug text-[var(--color-brand)] group-hover:underline">
                    {article.title}
                  </h3>
                  <Meta article={article} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function RelatedStories({
  articles: [main, ...others],
}: {
  articles: ArticleSummary[];
}) {
  if (!main) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div>
        <ArticleTile article={main} />
        <p className="mt-2 line-clamp-3 text-sm text-[var(--color-muted)]">
          {main.summary}
        </p>
      </div>
      <ul className="divide-y divide-[var(--color-border)]">
        {others.map((article) => (
          <li key={article.slug}>
            <Link
              href={`/news/${article.slug}`}
              className={`group grid min-h-16 grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-2 py-2 lg:gap-3 ${focusRing}`}
            >
              <Cover article={article} size={600} />
              <span className="min-w-0">
                <span className="line-clamp-2 text-sm font-semibold text-[var(--color-brand-hover)] group-hover:underline">
                  {article.title}
                </span>
                <Meta article={article} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ArticleTile({ article }: { article: ArticleSummary }) {
  return (
    <Link
      href={`/news/${article.slug}`}
      className={`group block rounded-[var(--radius-control)] ${focusRing}`}
    >
      <Cover article={article} size={600} />
      <h3 className="mt-2.5 line-clamp-3 break-words text-[17px] font-bold leading-snug text-[var(--color-brand)] group-hover:underline">
        {article.title}
      </h3>
      <Meta article={article} />
    </Link>
  );
}

function Cover({
  article: { coverImageUrl, topic },
  size,
  isFirst = false,
}: {
  article: ArticleSummary;
  size: 600 | 1200;
  isFirst?: boolean;
}) {
  const shape =
    'aspect-video w-full rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)]';
  return coverImageUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={pictureAt(coverImageUrl, size)}
      alt=""
      width={size}
      height={(size * 9) / 16}
      loading={isFirst ? 'eager' : 'lazy'}
      fetchPriority={isFirst ? 'high' : 'auto'}
      className={`${shape} object-cover`}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`${shape} grid place-items-center px-3 text-center font-editorial text-xl font-extrabold text-[var(--color-brand)]`}
    >
      {TOPICS[topic]}
    </span>
  );
}

function Meta({
  article: { topic, publishedOn },
}: {
  article: ArticleSummary;
}) {
  return (
    <span className="mt-1.5 block text-[15px] text-[var(--color-muted)]">
      {TOPICS[topic]}, {shortDate(publishedOn)}
    </span>
  );
}

export function Mentioned({ products }: { products: PublicProductSummary[] }) {
  return (
    <section>
      <h2 className={sideHeading}>Món đang được nhắc tới</h2>
      <ul className="mt-2">
        {products.map(({ id, slug, name, category, thumbnail, priceRange }) => (
          <li key={id} className="border-b-2 border-[var(--color-brand-soft)]">
            <Link
              href={`/products/${slug}`}
              className={`group flex items-center gap-3 rounded-[var(--radius-control)] py-3 ${focusRing}`}
            >
              {thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={pictureAt(thumbnail.url, 200)}
                  alt=""
                  width={72}
                  height={72}
                  loading="lazy"
                  className="h-[72px] w-[72px] shrink-0 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] object-cover"
                />
              ) : (
                <span className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-[var(--radius-control)] bg-[var(--color-brand-soft)]">
                  <GoodsArt
                    name={pickGoodsArt(name, category?.name ?? '')}
                    className="h-14 w-14"
                  />
                </span>
              )}
              <span className="min-w-0">
                <span className="line-clamp-2 break-words font-medium leading-snug group-hover:underline">
                  {name}
                </span>
                <span className="mt-0.5 block font-bold text-[var(--color-price)]">
                  {formatStartingPrice(priceRange)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Popular({ articles }: { articles: ArticleSummary[] }) {
  return (
    <section>
      <h2 className={sideHeading}>Đọc nhiều nhất</h2>
      <ol className="mt-2">
        {articles.map(({ slug, title }, index) => (
          <li
            key={slug}
            className="border-b-2 border-[var(--color-brand-soft)]"
          >
            <Link
              href={`/news/${slug}`}
              className={`group grid min-h-11 grid-cols-[2rem_minmax(0,1fr)] items-baseline gap-2 rounded-[var(--radius-control)] py-3 ${focusRing}`}
            >
              <span
                aria-hidden="true"
                className="font-editorial text-[28px] font-extrabold leading-none text-[var(--color-guava)]"
              >
                {index + 1}
              </span>
              <span className="break-words font-medium leading-snug group-hover:underline">
                {title}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
