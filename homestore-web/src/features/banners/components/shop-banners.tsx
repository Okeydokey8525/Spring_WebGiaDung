import React from 'react';
import Link from 'next/link';
import { shortDate } from '@/lib/format-date';
import { pictureAt } from '@/lib/picture-size';
import { cn } from '@/lib/utils/cn';
import { DISCOUNTS_HREF } from '@/features/catalog/model/product-filter';
import type { PublicBanner } from '../data/public-banners';

function bannerHref({
  productSlug,
  categorySlug,
  opensDiscounts,
}: PublicBanner): string {
  if (productSlug) return `/products/${productSlug}`;
  if (opensDiscounts) return DISCOUNTS_HREF;
  return categorySlug
    ? `/products?category=${encodeURIComponent(categorySlug)}`
    : '/products';
}

const srcSet = (url: string) =>
  url === pictureAt(url, 600)
    ? url
    : `${pictureAt(url, 600)} 600w, ${pictureAt(url, 1200)} 1200w`;

/**
 * Một banner thì trải hết bề ngang. Nhiều banner thì xếp cột trên máy tính, vuốt ngang trên điện thoại;
 * không tự chạy, để khách kịp đọc.
 */
export function ShopBanners({ banners }: { banners: PublicBanner[] }) {
  if (banners.length === 0) return null;
  const isAlone = banners.length === 1;

  return (
    <section aria-label="Shop giới thiệu" className="pt-4 lg:pt-6">
      <ul
        className={cn(
          !isAlone &&
            '-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:none] lg:mx-0 lg:grid lg:snap-none lg:gap-3.5 lg:overflow-visible lg:px-0',
          banners.length === 2 && 'lg:grid-cols-2',
          banners.length === 3 && 'lg:grid-cols-3'
        )}
      >
        {banners.map((banner, index) => (
          <li
            key={banner.id}
            className={cn(
              'grid',
              !isAlone && 'w-[86%] shrink-0 snap-start sm:w-[62%] lg:w-auto'
            )}
          >
            <Link
              href={bannerHref(banner)}
              className={cn(
                'group grid grid-rows-[auto_1fr] overflow-hidden rounded-[var(--radius-surface)] bg-[var(--color-brand)] text-white focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2',
                isAlone && 'lg:grid-cols-[1fr_2fr] lg:grid-rows-1'
              )}
            >
              <picture className={cn('block', isAlone && 'lg:order-2')}>
                <source
                  media="(min-width: 640px)"
                  srcSet={srcSet(banner.wideImageUrl)}
                  sizes={isAlone ? '(min-width: 1024px) 830px, 100vw' : '62vw'}
                />
                <img
                  src={pictureAt(banner.phoneImageUrl, 1200)}
                  srcSet={srcSet(banner.phoneImageUrl)}
                  sizes={isAlone ? '100vw' : '86vw'}
                  alt=""
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  className="aspect-[4/3] w-full object-cover sm:aspect-[5/2]"
                />
              </picture>
              <span
                className={cn(
                  'flex flex-col gap-3 p-4',
                  isAlone && 'lg:justify-center lg:gap-5 lg:p-8'
                )}
              >
                <span
                  className={cn(
                    'text-balance break-words font-editorial text-[26px] font-extrabold leading-[1.08]',
                    isAlone && 'lg:text-[40px]'
                  )}
                >
                  {banner.title}
                </span>
                <span
                  className={cn(
                    'mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2',
                    isAlone && 'lg:mt-0 lg:flex-col lg:items-start'
                  )}
                >
                  {banner.endsOn && (
                    <span>Đến hết {shortDate(banner.endsOn)}</span>
                  )}
                  <span className="rounded-[var(--radius-control)] bg-[var(--color-sun)] px-4 py-2 font-bold text-[var(--color-brand-hover)] group-hover:bg-[#ffc71f]">
                    Xem hàng
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
