'use client';

import React from 'react';
import Link from 'next/link';
import { useWishlist } from '../context/wishlist-context';
import { formatVND, formatVNDRange } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';

export function WishlistView() {
  const { items, itemCount, removeFromWishlist, clearWishlist } = useWishlist();

  if (itemCount === 0) {
    return (
      <div className="mt-6 rounded-[var(--radius-surface)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
        <div
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-brand-soft)] text-2xl text-[var(--color-brand-hover)]"
          aria-hidden="true"
        >
          ♡
        </div>
        <h3 className="mt-4 text-lg font-semibold text-[var(--color-primary)]">
          Danh sách yêu thích của bạn đang trống
        </h3>
        <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-[var(--color-muted)]">
          Hãy thả tim những món đồ gia dụng bạn yêu thích để dễ dàng theo dõi giá và mua lại sau này.
        </p>
        <Link
          href="/products"
          className="mt-5 inline-flex min-h-10 items-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-hover)]"
        >
          Khám phá sản phẩm ngay →
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[var(--color-muted)]">
          Đang lưu <strong className="text-[var(--color-primary)]">{itemCount}</strong> sản phẩm yêu thích
        </span>
        <button
          type="button"
          onClick={() => {
            if (confirm('Bạn có chắc muốn xóa tất cả sản phẩm khỏi danh sách yêu thích?')) {
              clearWishlist();
            }
          }}
          className="text-xs font-semibold text-rose-600 hover:underline"
        >
          Xóa tất cả
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const displayPrice = item.priceRange
            ? formatVNDRange(item.priceRange.minPrice, item.priceRange.maxPrice)
            : item.price
            ? formatVND(item.price)
            : 'Liên hệ';

          return (
            <div
              key={item.id}
              className="group relative flex flex-col overflow-hidden rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-subtle)] transition-all hover:border-[var(--color-brand)] hover:shadow-md"
            >
              {/* Product Thumbnail */}
              <Link
                href={`/products/${item.slug}`}
                className="relative aspect-square w-full overflow-hidden bg-[var(--color-canvas)]"
              >
                {item.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={pictureAt(item.thumbnailUrl, 600)}
                    alt={item.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-[var(--color-muted)]">
                    No image
                  </div>
                )}

                <button
                  type="button"
                  aria-label="Xóa khỏi yêu thích"
                  onClick={(e) => {
                    e.preventDefault();
                    removeFromWishlist(item.id);
                  }}
                  className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-rose-600 shadow-sm transition-transform hover:scale-110"
                >
                  ✕
                </button>
              </Link>

              {/* Product Info */}
              <div className="flex flex-1 flex-col p-4">
                {item.categoryName && (
                  <span className="text-[11px] font-semibold text-[var(--color-muted)]">
                    {item.categoryName}
                  </span>
                )}
                <Link
                  href={`/products/${item.slug}`}
                  className="mt-1 line-clamp-2 text-xs font-bold text-[var(--color-primary)] hover:text-[var(--color-brand)]"
                >
                  {item.name}
                </Link>

                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-sm font-bold text-[var(--color-brand-hover)]">
                    {displayPrice}
                  </span>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--color-border)]">
                  <Link
                    href={`/products/${item.slug}`}
                    className="flex h-9 w-full items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand)] text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-hover)]"
                  >
                    Xem sản phẩm →
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
