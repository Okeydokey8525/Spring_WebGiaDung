import React from 'react';
import Link from 'next/link';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import { GoodsRail } from '@/components/home/goods-rail';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';
import { formatStartingPrice } from '@/lib/format-currency';
import { shortDate } from '@/lib/format-date';
import { pictureAt } from '@/lib/picture-size';
import type { News } from '../data/public-articles';
import { type ArticleSummary, newsHref, TOPICS } from '../model/article';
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
  pages,
}: {
  news: News;
  /** Các nút sang trang, đứng ngay dưới danh sách bài mới. */
  pages: React.ReactNode;
}) {
  const { hotTopics, featured, mostViewed, latest, popular, products, blocks } =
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
                  className={`group block overflow-hidden rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] hover:bg-[var(--color-sun)] ${focusRing}`}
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
                  <span className="block px-3 py-2.5">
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

      {mostViewed.length > 0 && (
        <section>
          <h2 className={heading}>Xem nhiều gần đây</h2>
          <GoodsRail label="Bài xem nhiều gần đây">
            {mostViewed.map((article) => (
              <ArticleTile key={article.slug} article={article} />
            ))}
          </GoodsRail>
        </section>
      )}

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
        className={`group block rounded-[var(--radius-surface)] ${focusRing}`}
      >
        <Cover article={main} size={1200} isFirst />
        <h2 className="mt-4 text-balance break-words font-editorial text-[29px] font-extrabold leading-[1.12] text-[var(--color-brand)] group-hover:underline lg:text-[40px]">
          {main.title}
        </h2>
        <p className="mt-2 line-clamp-3 max-w-[68ch] break-words text-lg">
          {main.summary}
        </p>
        <Meta article={main} />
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

function Mentioned({ products }: { products: PublicProductSummary[] }) {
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

function Popular({ articles }: { articles: ArticleSummary[] }) {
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
