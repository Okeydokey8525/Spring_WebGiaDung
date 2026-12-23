'use client';

import React, { useEffect, useRef } from 'react';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import type { PublicProductDetail } from '@/features/catalog/model/public-product';
import { pictureAt } from '@/lib/picture-size';
import { cn } from '@/lib/utils/cn';

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]';

/** Vuốt ngang để xem ảnh; hàng ảnh nhỏ bên dưới bấm để nhảy tới. Chưa có ảnh thì hiện hình vẽ. */
export function ProductMediaPanel({
  product,
  activeIndex,
  onActiveIndexChange,
}: {
  product: PublicProductDetail;
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const media = product.media ?? [];

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const left = activeIndex * strip.clientWidth;
    if (Math.abs(strip.scrollLeft - left) > strip.clientWidth / 2)
      strip.scrollTo({ left });
  }, [activeIndex]);

  if (media.length === 0) {
    return (
      <div className="grid aspect-[4/3] place-items-center rounded-[var(--radius-surface)] bg-[var(--color-accent-warm)] lg:aspect-square">
        <GoodsArt
          name={pickGoodsArt(product.name, product.category?.name)}
          className="h-[78%] w-[78%]"
        />
      </div>
    );
  }

  return (
    <section aria-label={`Ảnh ${product.name}`}>
      <div
        ref={stripRef}
        tabIndex={media.length > 1 ? 0 : undefined}
        role="group"
        aria-label="Ảnh lớn"
        onScroll={({ currentTarget: strip }) => {
          const index = Math.round(strip.scrollLeft / strip.clientWidth);
          const isSettled =
            Math.abs(strip.scrollLeft - index * strip.clientWidth) < 2;
          if (isSettled && index !== activeIndex) onActiveIndexChange(index);
        }}
        className={`flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] [scrollbar-width:none] ${focusRing}`}
      >
        {media.map((item, index) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={item.id}
            src={item.url}
            alt={item.altText || `${product.name}, ảnh ${index + 1}`}
            width={600}
            height={600}
            loading={index === 0 ? 'eager' : 'lazy'}
            fetchPriority={index === 0 ? 'high' : 'auto'}
            className="h-full w-full shrink-0 snap-center object-cover"
          />
        ))}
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
                  'block h-16 w-16 overflow-hidden rounded-[var(--radius-control)] border-3 lg:h-20 lg:w-20',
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
    </section>
  );
}
