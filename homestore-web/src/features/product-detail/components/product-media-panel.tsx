import React from 'react';
import type { ProductDetailItem } from './product-detail-summary';
import { ProductMediaPlaceholder } from '@/features/catalog/components/product-media-placeholder';
import type { MediaVariantKey } from '@/features/catalog/model/catalog-item';
import type { PublicMedia } from '@/features/catalog/model/public-product';

interface ProductMediaPanelProps {
  item: ProductDetailItem;
  mediaVariant?: MediaVariantKey;
  mediaList?: PublicMedia[];
  activeMediaIndex?: number;
  onSelectMediaIndex?: (index: number) => void;
}

export function ProductMediaPanel({
  item,
  mediaVariant = 'neutral',
  mediaList,
  activeMediaIndex = 0,
  onSelectMediaIndex,
}: ProductMediaPanelProps) {
  const isPublic = 'category' in item && typeof item.category === 'object';
  const effectiveMediaList =
    mediaList || (isPublic && item.media ? item.media : []);

  const activeMedia =
    effectiveMediaList.length > 0
      ? effectiveMediaList[Math.min(activeMediaIndex, effectiveMediaList.length - 1)]
      : null;

  const variant =
    'mediaVariant' in item && item.mediaVariant
      ? item.mediaVariant
      : mediaVariant;

  return (
    <section aria-label={`Hình ảnh ${item.name}`} className="w-full">
      <div className="overflow-hidden rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-subtle)]">
        <div className="relative aspect-square w-full overflow-hidden bg-[var(--color-surface-subtle)]">
          {activeMedia ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activeMedia.url}
              alt={activeMedia.altText || item.name}
              className="h-full w-full object-cover transition-opacity duration-300"
            />
          ) : (
            <ProductMediaPlaceholder
              variant={variant}
              className="h-full w-full"
            />
          )}

          {activeMedia?.isPrimary && (
            <span className="absolute left-3 top-3 rounded-[var(--radius-pill)] bg-white/90 px-3 py-1 text-xs font-semibold text-[var(--color-brand-hover)] shadow-sm backdrop-blur">
              Ảnh chính
            </span>
          )}
        </div>
      </div>

      {effectiveMediaList.length > 1 && (
        <div className="mt-4 flex gap-2.5 overflow-x-auto pb-1">
          {effectiveMediaList.map((media, idx) => {
            const isActive = idx === activeMediaIndex;
            return (
              <button
                key={media.id}
                type="button"
                onClick={() => onSelectMediaIndex?.(idx)}
                className={`relative aspect-square h-20 flex-shrink-0 overflow-hidden rounded-[var(--radius-surface)] border-2 bg-[var(--color-surface-subtle)] transition-all ${
                  isActive
                    ? 'border-[var(--color-brand-hover)] shadow-sm ring-2 ring-[var(--color-brand-soft)]'
                    : 'border-[var(--color-border)] opacity-70 hover:opacity-100'
                }`}
                aria-label={`Xem ảnh ${idx + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={media.url}
                  alt={media.altText || `Ảnh thu nhỏ ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {effectiveMediaList.length === 0 && (
        <div className="mt-3 rounded-[var(--radius-control)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm leading-6 text-[var(--color-muted)]">
          Hình ảnh sản phẩm sẽ được hiển thị tại khu vực này khi có dữ liệu ảnh.
        </div>
      )}
    </section>
  );
}
