import React from 'react';
import Link from 'next/link';
import { GoodsCard } from '@/features/catalog/components/goods-card';
import { categoryHref } from '@/features/catalog/model/home-groups';
import type {
  PublicCategoryTreeItem,
  PublicProductSummary,
} from '@/features/catalog/model/public-product';
import { pictureAt } from '@/lib/picture-size';
import { GoodsRail } from './goods-rail';

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2';
const srcSet = (url: string) =>
  `${pictureAt(url, 600)} 600w, ${pictureAt(url, 1200)} 1200w`;

/** Một nhóm hàng ở trang chủ: một banner lớn, các nhóm con, rồi hàng món tự chạy. */
export function CategoryBlock({
  category,
  goods,
}: {
  category: PublicCategoryTreeItem;
  goods: PublicProductSummary[];
}) {
  if (goods.length === 0) return null;
  const href = categoryHref(category.slug);
  const headingId = `khoi-${category.slug}`;
  const children = category.children ?? [];

  return (
    <section aria-labelledby={headingId}>
      <Link
        href={href}
        className={`khoi-banner group relative block overflow-hidden rounded-[var(--radius-surface)] text-white ${category.bannerUrl ? 'khoi-co-anh' : ''} ${focusRing}`}
      >
        {category.bannerUrl && category.bannerPhoneUrl && (
          <picture>
            <source
              media="(min-width: 640px)"
              srcSet={srcSet(category.bannerUrl)}
              sizes="(min-width: 1240px) 1176px, 100vw"
            />
            <img
              src={pictureAt(category.bannerPhoneUrl, 1200)}
              srcSet={srcSet(category.bannerPhoneUrl)}
              sizes="100vw"
              alt=""
              loading="lazy"
              decoding="async"
            />
          </picture>
        )}
        <span className="khoi-chu">
          <h2
            id={headingId}
            className="text-balance font-editorial text-[46px] font-extrabold leading-[0.98] sm:text-[60px] lg:text-[78px]"
          >
            {category.name}
          </h2>
          {category.description && (
            <span className="mt-2 line-clamp-2 text-[17px] leading-[1.45] lg:mt-3 lg:text-xl">
              {category.description}
            </span>
          )}
          <span className="mt-4 inline-flex min-h-[50px] items-center rounded-[var(--radius-control)] bg-[var(--color-sun)] px-5 text-[17px] font-bold text-[var(--color-brand-hover)] group-hover:bg-[#ffc71f] lg:mt-5">
            Xem hàng
          </span>
        </span>
      </Link>

      {children.length > 0 && (
        <ul className="-mx-4 mt-4 flex gap-2.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 lg:mt-5">
          {children.map((child) => (
            <li key={child.id} className="shrink-0">
              <Link
                href={categoryHref(child.slug)}
                className={`inline-flex min-h-[46px] items-center rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] px-[18px] font-semibold text-[var(--color-brand-hover)] hover:bg-[var(--color-sun)] ${focusRing}`}
              >
                {child.name}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <GoodsRail label={`Hàng ${category.name}`} allHref={href}>
        {goods.map((product, index) => (
          <GoodsCard
            key={product.id}
            product={product}
            // Các khối nằm dưới màn hình đầu, ảnh nào cũng tải sau.
            position={index + 4}
            headingLevel="h3"
          />
        ))}
      </GoodsRail>
    </section>
  );
}
