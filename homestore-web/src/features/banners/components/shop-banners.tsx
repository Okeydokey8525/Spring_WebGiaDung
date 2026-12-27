import React from 'react';
import Link from 'next/link';
import { DISCOUNTS_HREF } from '@/features/catalog/model/product-filter';
import { shortDate } from '@/lib/format-date';
import { pictureAt } from '@/lib/picture-size';
import { cn } from '@/lib/utils/cn';
import type { PublicBanner } from '../data/public-banners';
import { BannerSlider } from './banner-slider';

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

const cardClass =
  'group h-full overflow-hidden bg-[var(--color-brand)] text-white focus:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-[var(--color-sun)]';

const seeGoods = (
  <span className="shrink-0 rounded-[var(--radius-control)] bg-[var(--color-sun)] px-4 py-2 font-bold text-[var(--color-brand-hover)] group-hover:bg-[#ffc71f]">
    Xem hàng
  </span>
);

/**
 * Máy tính: banner lớn trượt ở giữa, banner đứng ở hai bên. Điện thoại: tất cả nằm chung một hàng để vuốt.
 * Không có banner hai bên thì banner lớn trải hết bề ngang.
 */
export function ShopBanners({ banners }: { banners: PublicBanner[] }) {
  if (banners.length === 0) return null;
  const main = banners.filter(({ place }) => place === 'MAIN');
  const hasMain = main.length > 0;
  // Chỉ còn banner hai bên thì chúng lên thay chỗ banner lớn, bằng ảnh nằm ngang của điện thoại.
  const large = hasMain
    ? main
    : banners.map((banner) => ({
        ...banner,
        wideImageUrl: banner.phoneImageUrl,
      }));
  const sides = hasMain ? banners.filter(({ place }) => place === 'SIDE') : [];
  const isFull = sides.length === 0;

  return (
    <section
      aria-label="Shop giới thiệu"
      className={cn(
        'lg:grid lg:gap-3.5',
        sides.length === 1 && 'lg:grid-cols-[minmax(0,1fr)_204px]',
        sides.length === 2 && 'lg:grid-cols-[204px_minmax(0,1fr)_204px]'
      )}
    >
      <BannerSlider>
        {large.map((banner, index) => (
          <LargeBanner
            key={banner.id}
            banner={banner}
            isFull={isFull}
            isFirst={index === 0}
          />
        ))}
        {sides.map((banner) => (
          <LargeBanner
            key={banner.id}
            banner={{ ...banner, wideImageUrl: banner.phoneImageUrl }}
            className="lg:hidden"
          />
        ))}
      </BannerSlider>
      {sides.map((banner, index) => (
        <SideBanner
          key={banner.id}
          banner={banner}
          // Hai banner thì một cái nằm bên trái; trong mã vẫn đứng sau để đọc banner lớn trước.
          className={index === 0 && sides.length === 2 ? 'lg:-order-1' : ''}
        />
      ))}
    </section>
  );
}

function LargeBanner({
  banner,
  isFull = false,
  isFirst = false,
  className,
}: {
  banner: PublicBanner;
  isFull?: boolean;
  isFirst?: boolean;
  className?: string;
}) {
  return (
    <li className={cn('w-full shrink-0 snap-start', className)}>
      <Link
        href={bannerHref(banner)}
        className={cn(
          cardClass,
          'grid grid-rows-[auto_1fr]',
          isFull && 'lg:grid-cols-[1fr_2fr] lg:grid-rows-1'
        )}
      >
        <picture className={cn('block', isFull && 'lg:order-2')}>
          <source
            media="(min-width: 640px)"
            srcSet={srcSet(banner.wideImageUrl)}
            sizes="(min-width: 1024px) 800px, 100vw"
          />
          <img
            src={pictureAt(banner.phoneImageUrl, 1200)}
            srcSet={srcSet(banner.phoneImageUrl)}
            sizes="100vw"
            alt=""
            fetchPriority={isFirst ? 'high' : 'auto'}
            loading={isFirst ? 'eager' : 'lazy'}
            className="aspect-[4/3] w-full object-cover sm:aspect-[5/2]"
          />
        </picture>
        <span
          className={cn(
            'flex flex-wrap items-center justify-between gap-x-5 gap-y-3 p-4',
            isFull && 'lg:flex-col lg:items-start lg:justify-center lg:p-8'
          )}
        >
          <span className="min-w-0 flex-[1_1_15rem] lg:flex-initial">
            <span
              className={cn(
                'block text-balance break-words font-editorial text-[28px] font-extrabold leading-[1.06]',
                isFull ? 'lg:text-[42px]' : 'lg:text-[34px]'
              )}
            >
              {banner.title}
            </span>
            {banner.endsOn && (
              <span className="mt-1 block">
                Đến hết {shortDate(banner.endsOn)}
              </span>
            )}
          </span>
          {seeGoods}
        </span>
      </Link>
    </li>
  );
}

/** Chỉ có trên máy tính. Cao bằng banner lớn bên cạnh, ảnh chiếm phần còn lại. */
function SideBanner({
  banner,
  className,
}: {
  banner: PublicBanner;
  className?: string;
}) {
  return (
    <Link
      href={bannerHref(banner)}
      className={cn(
        cardClass,
        'hidden rounded-[var(--radius-surface)] lg:flex lg:flex-col',
        className
      )}
    >
      <span className="relative block min-h-[180px] flex-1">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={pictureAt(banner.wideImageUrl, 600)}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </span>
      <span className="grid justify-items-start gap-3 p-4">
        <span className="line-clamp-3 text-balance break-words font-editorial text-[23px] font-extrabold leading-[1.08]">
          {banner.title}
        </span>
        {seeGoods}
      </span>
    </Link>
  );
}
