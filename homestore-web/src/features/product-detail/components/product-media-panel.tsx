'use client';

import React, { useEffect, useRef, useState } from 'react';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import type {
  PublicMedia,
  PublicProductDetail,
} from '@/features/catalog/model/public-product';
import { pictureAt } from '@/lib/picture-size';
import { cn } from '@/lib/utils/cn';
import { PictureZoom } from './picture-zoom';

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]';

const arrow = `absolute top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-[var(--radius-control)] bg-[var(--color-brand)] pb-1 text-3xl font-bold text-white hover:bg-[var(--color-brand-hover)] disabled:invisible lg:grid ${focusRing}`;

/**
 * Vuốt ngang hoặc bấm mũi tên để xem ảnh, bấm vào ảnh để phóng to. Ảnh giữ nguyên khung chụp, không cắt mất món.
 * Chưa có ảnh thì hiện hình vẽ.
 */
export function ProductMediaPanel({
  product,
  media,
  activeIndex,
  onActiveIndexChange,
}: {
  product: PublicProductDetail;
  media: PublicMedia[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const [isZooming, setIsZooming] = useState(false);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const left = activeIndex * strip.clientWidth;
    if (Math.abs(strip.scrollLeft - left) > strip.clientWidth / 2)
      strip.scrollTo({ left });
  }, [activeIndex]);

  if (media.length === 0) {
    return (
      <div
        data-anh-mon
        className="grid aspect-[4/3] place-items-center rounded-[var(--radius-surface)] bg-[var(--color-accent-warm)] lg:aspect-square">
        <GoodsArt
          name={pickGoodsArt(product.name, product.category?.name)}
          className="h-[78%] w-[78%]"
        />
      </div>
    );
  }

  const kindOf = (item: PublicMedia) =>
    (product.variants ?? []).find(({ id }) => id === item.variantId)?.title;
  const activeKind = kindOf(media[activeIndex]);

  return (
    <section aria-label={`Ảnh ${product.name}`} className="min-w-0">
      <div className="relative">
        <div
          ref={stripRef}
          onScroll={({ currentTarget: strip }) => {
            const index = Math.round(strip.scrollLeft / strip.clientWidth);
            const isSettled =
              Math.abs(strip.scrollLeft - index * strip.clientWidth) < 2;
            if (isSettled && index !== activeIndex) onActiveIndexChange(index);
          }}
          className="flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[var(--radius-surface)] border-2 border-[var(--color-brand-soft)] bg-white [scrollbar-width:none]"
        >
          {media.map((item, index) => (
            <button
              key={item.id}
              type="button"
              tabIndex={index === activeIndex ? undefined : -1}
              aria-label={`Phóng to ảnh ${index + 1}`}
              onClick={() => setIsZooming(true)}
              className={`h-full w-full shrink-0 cursor-zoom-in snap-center focus-visible:ring-inset ${focusRing}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                data-anh-mon={index === activeIndex ? '' : undefined}
                src={pictureAt(item.url, 600)}
                srcSet={`${pictureAt(item.url, 600)} 600w, ${pictureAt(item.url, 1200)} 1200w`}
                sizes="(min-width: 1024px) 590px, 100vw"
                alt={item.altText || `${product.name}, ảnh ${index + 1}`}
                width={600}
                height={600}
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'auto'}
                className="h-full w-full object-contain"
              />
            </button>
          ))}
        </div>

        {(media.length > 1 || activeKind) && (
          <p className="pointer-events-none absolute bottom-3 right-3 max-w-[80%] truncate rounded-[var(--radius-control)] bg-[var(--color-brand-hover)] px-3 py-1 text-[15px] font-bold text-white">
            {[
              activeKind,
              media.length > 1 && `${activeIndex + 1}/${media.length}`,
            ]
              .filter(Boolean)
              .join(', ')}
          </p>
        )}
        {media.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Ảnh trước"
              disabled={activeIndex === 0}
              onClick={() => onActiveIndexChange(activeIndex - 1)}
              className={`${arrow} left-3`}
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Ảnh sau"
              disabled={activeIndex === media.length - 1}
              onClick={() => onActiveIndexChange(activeIndex + 1)}
              className={`${arrow} right-3`}
            >
              ›
            </button>
          </>
        )}
      </div>

      {media.length > 1 && (
        <ul className="mt-2.5 flex flex-wrap gap-2.5">
          {media.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onActiveIndexChange(index)}
                aria-label={`Xem ảnh ${index + 1}`}
                aria-current={index === activeIndex ? 'true' : undefined}
                className={cn(
                  'block h-16 w-16 overflow-hidden rounded-[var(--radius-control)] border-3 bg-white lg:h-[76px] lg:w-[76px]',
                  index === activeIndex
                    ? 'border-[var(--color-brand)]'
                    : 'border-[var(--color-brand-soft)] hover:border-[var(--color-sun)]',
                  focusRing
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pictureAt(item.url, 200)}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      {isZooming && (
        <PictureZoom
          media={media}
          index={activeIndex}
          name={product.name}
          onIndexChange={onActiveIndexChange}
          onClose={() => setIsZooming(false)}
        />
      )}
    </section>
  );
}
