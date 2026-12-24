'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useCart } from '../context/cart-context';
import { formatVND } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';
import { ShoppingBagIcon } from '@/components/layout/site-icons';

export function CartView() {
  const { cart, itemCount, subtotal, isLoading, updateItem, removeItem, clearCart } = useCart();
  const [busyItemId, setBusyItemId] = useState<number | null>(null);

  const items = cart?.items || [];
  const saved = items.reduce(
    (sum, { compareAtPrice, unitPrice, quantity }) =>
      sum + Math.max((compareAtPrice ?? 0) - unitPrice, 0) * quantity,
    0
  );

  const handleUpdateQty = async (itemId: number, newQty: number) => {
    try {
      setBusyItemId(itemId);
      await updateItem(itemId, newQty);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemove = async (itemId: number) => {
    try {
      setBusyItemId(itemId);
      await removeItem(itemId);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleClear = async () => {
    if (confirm('Bạn có chắc chắn muốn xóa toàn bộ sản phẩm trong giỏ hàng?')) {
      await clearCart();
    }
  };

  if (isLoading && !cart) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-[var(--color-brand)] border-r-transparent" />
          <p className="mt-3 text-sm text-[var(--color-muted)]">Đang tải giỏ hàng...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-subtle)]">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand-hover)]">
          <ShoppingBagIcon aria-hidden="true" width={28} height={28} />
        </div>
        <h2 className="text-2xl font-semibold text-[var(--color-primary)]">
          Giỏ hàng của bạn đang trống
        </h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-[var(--color-muted)]">
          Chọn món cần mua rồi bấm Thêm, món đó sẽ nằm ở đây.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-6 py-2.5 font-semibold text-white transition-colors hover:bg-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
        >
          Khám phá sản phẩm ngay →
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      {/* Cart Items List */}
      <div className="lg:col-span-8">
        <div className="overflow-hidden rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-subtle)]">
          <div className="flex items-center justify-between border-b border-[var(--color-border)] px-6 py-4">
            <h2 className="font-semibold text-[var(--color-primary)]">
              Danh sách sản phẩm ({itemCount})
            </h2>
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline"
            >
              Xóa tất cả
            </button>
          </div>

          <ul className="divide-y divide-[var(--color-border)]">
            {items.map((item) => {
              const isBusy = busyItemId === item.id;
              return (
                <li key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-6">
                  {/* Thumbnail */}
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="relative aspect-square h-24 w-24 shrink-0 overflow-hidden rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-[var(--color-surface-subtle)]"
                  >
                    {item.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pictureAt(item.thumbnailUrl, 200)}
                        alt={item.productName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-[var(--color-muted)]">
                        No image
                      </div>
                    )}
                  </Link>

                  {/* Product Info */}
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.productSlug}`}
                      className="font-semibold text-[var(--color-primary)] hover:text-[var(--color-brand-hover)] hover:underline"
                    >
                      {item.productName}
                    </Link>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
                      <span className="font-medium text-[var(--color-brand)]">{item.variantTitle}</span>
                      <span>•</span>
                      <span>SKU: {item.sku}</span>
                    </div>

                    <div className="mt-2 text-sm font-bold text-[var(--color-brand-hover)] sm:hidden">
                      {formatVND(item.unitPrice)}
                      {item.compareAtPrice && item.compareAtPrice > item.unitPrice ? (
                        <s className="ml-2 font-normal text-[var(--color-muted)]">
                          <span className="sr-only">Giá cũ </span>
                          {formatVND(item.compareAtPrice)}
                        </s>
                      ) : null}
                    </div>
                  </div>

                  {/* Unit Price (Desktop) */}
                  <div className="hidden text-right text-sm sm:block sm:w-28">
                    <div className="font-bold text-[var(--color-primary)]">
                      {formatVND(item.unitPrice)}
                    </div>
                    {item.compareAtPrice && item.compareAtPrice > item.unitPrice && (
                      <div className="text-xs text-[var(--color-muted)] line-through">
                        {formatVND(item.compareAtPrice)}
                      </div>
                    )}
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-24 items-center justify-between rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2">
                      <button
                        type="button"
                        disabled={isBusy || item.quantity <= 1}
                        onClick={() => handleUpdateQty(item.id, item.quantity - 1)}
                        className="flex h-6 w-6 items-center justify-center rounded font-bold text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] disabled:opacity-30"
                        aria-label="Giảm"
                      >
                        -
                      </button>
                      <span className="text-xs font-semibold text-[var(--color-primary)]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || item.quantity >= item.maxAvailableQuantity}
                        onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                        className="flex h-6 w-6 items-center justify-center rounded font-bold text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] disabled:opacity-30"
                        aria-label="Tăng"
                      >
                        +
                      </button>
                    </div>

                    {/* Remove button */}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemove(item.id)}
                      className="rounded p-1 text-[var(--color-muted)] hover:text-rose-600 disabled:opacity-40"
                      aria-label="Xóa sản phẩm này"
                    >
                      <span className="text-sm font-bold">✕</span>
                    </button>
                  </div>

                  {/* Line Total */}
                  <div className="w-28 text-right font-bold text-[var(--color-brand-hover)]">
                    {formatVND(item.lineTotal)}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Order Summary Sidebar */}
      <div className="lg:col-span-4">
        <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)]">
          <h2 className="font-editorial text-xl font-semibold text-[var(--color-brand-hover)]">
            Tóm tắt đơn hàng
          </h2>

          <div className="mt-5 space-y-3 divide-y divide-[var(--color-border)] text-sm">
            <div className="flex justify-between pt-2 text-[var(--color-muted)]">
              <span>Tạm tính ({itemCount} món)</span>
              <span className="font-semibold text-[var(--color-primary)]">{formatVND(subtotal)}</span>
            </div>

            {saved > 0 && (
              <div className="flex justify-between pt-3 font-semibold text-[var(--color-price)]">
                <span>Rẻ hơn giá thường</span>
                <span>{formatVND(saved)}</span>
              </div>
            )}

            <div className="flex justify-between pt-3 text-[var(--color-muted)]">
              <span>Phí vận chuyển</span>
              <span className="font-semibold text-[var(--color-primary)]">Shop báo khi xác nhận</span>
            </div>

            <div className="flex justify-between pt-3 text-base font-bold text-[var(--color-primary)]">
              <span>Tiền hàng (chưa gồm ship)</span>
              <span className="text-xl text-[var(--color-brand-hover)]">{formatVND(subtotal)}</span>
            </div>
          </div>

          <Link
            href="/checkout"
            className="mt-6 flex h-12 w-full items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand-hover)] px-6 font-bold text-white shadow-sm transition-colors hover:bg-[var(--color-brand)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
          >
            Tiến hành đặt hàng
          </Link>

          <div className="mt-4 text-center">
            <Link
              href="/products"
              className="text-xs font-semibold text-[var(--color-brand)] hover:underline"
            >
              ← Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
