import React from 'react';
import Link from 'next/link';
import { DISCOUNTS_HREF } from '@/features/catalog/model/product-filter';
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
    : `${pictureAt(url, 200)} 200w, ${pictureAt(url, 600)} 600w, ${pictureAt(url, 1200)} 1200w`;

const cardClass =
  'group h-full overflow-hidden rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-white text-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-[var(--color-brand)]';
const caption =
  'grid h-[3.5rem] flex-none place-items-center px-3 py-1 text-center text-sm font-semibold leading-snug group-hover:underline sm:text-base';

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
          <LargeBanner key={banner.id} banner={banner} isFirst={index === 0} />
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
  isFirst = false,
  className,
}: {
  banner: PublicBanner;
  isFirst?: boolean;
  className?: string;
}) {
  return (
    <li className={cn('w-full shrink-0 snap-start', className)}>
      <Link
        href={bannerHref(banner)}
        className={cn(cardClass, 'flex flex-col')}
      >
        <picture className="block">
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
            className="aspect-[16/9] w-full object-cover sm:aspect-[5/2]"
          />
        </picture>
        <span className={caption}>
          <span className="line-clamp-2">{banner.title}</span>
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
          srcSet={srcSet(banner.wideImageUrl)}
          sizes="204px"
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </span>
      <span className={caption}>
        <span className="line-clamp-2">{banner.title}</span>
      </span>
    </Link>
  );
}
