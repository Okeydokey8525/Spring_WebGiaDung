'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCart } from '../context/cart-context';
import { formatVND } from '@/lib/format-currency';
import { ShoppingBagIcon } from '@/components/layout/site-icons';
import { CartPicture } from './cart-picture';

function readSelection(key: string | null): number[] {
  if (!key) return [];
  try {
    const ids: unknown = JSON.parse(sessionStorage.getItem(key) ?? '[]');
    return Array.isArray(ids) ? ids.filter((id): id is number => Number.isSafeInteger(id) && id > 0) : [];
  } catch {
    return [];
  }
}

export function CartView() {
  const context = useCart();
  return <CartContents key={context.cart?.id ?? 'empty'} context={context} />;
}

function CartContents({ context }: { context: ReturnType<typeof useCart> }) {
  const {
    cart,
    itemCount,
    isLoading,
    updateItem,
    removeItem,
    clearCart,
    error,
  } = context;
  const selectionKey = cart?.id ? 'homestore_cart_selection_' + cart.id : null;
  const [busyItemId, setBusyItemId] = useState<number | null>(null);
  const [selected, setSelected] = useState(() => readSelection(selectionKey));

  const items = cart?.items || [];
  const available = items.filter((item) => item.inStock);
  const chosen = available.filter((item) => selected.includes(item.id));
  const chosenIds = chosen.map(({ id }) => id).join(',');
  const checkoutHref = chosenIds ? '/checkout?mon=' + chosenIds : null;
  useEffect(() => {
    if (!selectionKey) return;
    try {
      if (chosenIds) sessionStorage.setItem(selectionKey, '[' + chosenIds + ']');
      else sessionStorage.removeItem(selectionKey);
    } catch {
      // Giỏ vẫn hoạt động trong phiên trang khi trình duyệt chặn lưu.
    }
  }, [selectionKey, chosenIds]);

  const chosenQuantity = chosen.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = chosen.reduce((sum, item) => sum + item.lineTotal, 0);
  const saved = chosen.reduce(
    (sum, { compareAtPrice, unitPrice, quantity }) =>
      sum + Math.max((compareAtPrice ?? 0) - unitPrice, 0) * quantity,
    0
  );

  const handleUpdateQty = async (itemId: number, newQty: number) => {
    try {
      setBusyItemId(itemId);
      await updateItem(itemId, newQty);
    } catch {
      // Cart context provides the error displayed above the list.
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemove = async (itemId: number) => {
    try {
      setBusyItemId(itemId);
      await removeItem(itemId);
    } catch {
      // Cart context provides the error displayed above the list.
    } finally {
      setBusyItemId(null);
    }
  };

  const handleClear = async () => {
    if (confirm('Bạn có chắc chắn muốn xóa toàn bộ sản phẩm trong giỏ hàng?')) {
      await clearCart().catch(() => undefined);
    }
  };

  if (isLoading && !cart) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-[var(--color-brand)] border-r-transparent" />
          <p className="mt-3 text-sm text-[var(--color-muted)]">
            Đang tải giỏ hàng...
          </p>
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
    <div className="grid gap-8 pb-20 lg:grid-cols-12 lg:items-start lg:pb-0">
      {/* Cart Items List */}
      <div className="lg:col-span-8">
        <div className="overflow-hidden rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-subtle)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] px-4 py-3 sm:px-6">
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
          <label className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-[var(--color-border)] px-4 font-semibold sm:px-6">
            <input
              type="checkbox"
              checked={
                available.length > 0 && chosen.length === available.length
              }
              disabled={available.length === 0}
              onChange={(event) =>
                setSelected(
                  event.target.checked ? available.map(({ id }) => id) : []
                )
              }
              className="size-5 accent-[var(--color-brand)]"
            />
            Chọn tất cả món còn hàng
          </label>
          {error && (
            <p role="alert" className="px-4 pt-3 text-[var(--color-price)]">
              {error}
            </p>
          )}

          <ul className="divide-y divide-[var(--color-border)]">
            {items.map((item) => {
              const isBusy = busyItemId === item.id;
              return (
                <li
                  key={item.id}
                  className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-3 p-4 md:flex md:gap-3 xl:gap-5"
                >
                  <label className="grid min-h-11 min-w-8 cursor-pointer place-items-center">
                    <input
                      type="checkbox"
                      aria-label={`Chọn ${item.productName} – ${item.variantTitle}`}
                      checked={item.inStock && selected.includes(item.id)}
                      disabled={!item.inStock}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setSelected((ids) =>
                          checked
                            ? [...ids, item.id]
                            : ids.filter((id) => id !== item.id)
                        );
                      }}
                      className="size-5 accent-[var(--color-brand)]"
                    />
                  </label>
                  {/* Thumbnail */}
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="relative aspect-square h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-[var(--color-surface-subtle)] sm:h-20 sm:w-20"
                  >
                    <CartPicture
                      url={item.thumbnailUrl}
                      name={item.productName}
                    />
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
                      <span className="font-medium text-[var(--color-brand)]">
                        {item.variantTitle}
                      </span>
                      <span>•</span>
                      <span>SKU: {item.sku}</span>
                    </div>

                    {!item.inStock && (
                      <p className="mt-1 text-sm font-semibold text-[var(--color-price)]">
                        Không đủ hàng
                      </p>
                    )}
                    <div className="mt-2 text-sm font-bold text-[var(--color-brand-hover)] xl:hidden">
                      {formatVND(item.unitPrice)}
                      {item.compareAtPrice &&
                      item.compareAtPrice > item.unitPrice ? (
                        <s className="ml-2 font-normal text-[var(--color-muted)]">
                          <span className="sr-only">Giá cũ </span>
                          {formatVND(item.compareAtPrice)}
                        </s>
                      ) : null}
                    </div>
                  </div>

                  {/* Unit Price (Desktop) */}
                  <div className="hidden text-right text-sm xl:block xl:w-24">
                    <div className="font-bold text-[var(--color-primary)]">
                      {formatVND(item.unitPrice)}
                    </div>
                    {item.compareAtPrice &&
                      item.compareAtPrice > item.unitPrice && (
                        <div className="text-xs text-[var(--color-muted)] line-through">
                          {formatVND(item.compareAtPrice)}
                        </div>
                      )}
                  </div>

                  {/* Quantity Stepper */}
                  <div className="col-span-2 flex items-center gap-2">
                    <div className="flex h-11 items-center justify-between rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)]">
                      <button
                        type="button"
                        disabled={isBusy || item.quantity <= 1}
                        onClick={() =>
                          handleUpdateQty(item.id, item.quantity - 1)
                        }
                        className="grid size-11 place-items-center rounded font-bold hover:bg-[var(--color-surface-subtle)] disabled:opacity-30"
                        aria-label="Giảm"
                      >
                        -
                      </button>
                      <span className="text-xs font-semibold text-[var(--color-primary)]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={
                          isBusy || item.quantity >= item.maxAvailableQuantity
                        }
                        onClick={() =>
                          handleUpdateQty(item.id, item.quantity + 1)
                        }
                        className="grid size-11 place-items-center rounded font-bold hover:bg-[var(--color-surface-subtle)] disabled:opacity-30"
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
                      className="grid min-h-11 min-w-8 place-items-center rounded text-[var(--color-muted)] hover:text-rose-600 disabled:opacity-40"
                      aria-label="Xóa sản phẩm này"
                    >
                      <span className="text-sm font-bold">✕</span>
                    </button>
                  </div>

                  {/* Line Total */}
                  <div className="text-right font-bold text-[var(--color-brand-hover)] md:min-w-24">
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
              <span>Tạm tính ({chosenQuantity} món)</span>
              <span className="font-semibold text-[var(--color-primary)]">
                {formatVND(subtotal)}
              </span>
            </div>

            {saved > 0 && (
              <div className="flex justify-between pt-3 font-semibold text-[var(--color-price)]">
                <span>Rẻ hơn giá thường</span>
                <span>{formatVND(saved)}</span>
              </div>
            )}

            <div className="flex justify-between pt-3 text-[var(--color-muted)]">
              <span>Phí vận chuyển</span>
              <span className="font-semibold text-[var(--color-primary)]">
                Shop báo khi xác nhận
              </span>
            </div>

            <div className="flex justify-between pt-3 text-base font-bold text-[var(--color-primary)]">
              <span>Tiền hàng (chưa gồm ship)</span>
              <span className="text-xl text-[var(--color-brand-hover)]">
                {formatVND(subtotal)}
              </span>
            </div>
          </div>

          {checkoutHref ? (
            <Link
              href={checkoutHref}
              className="mt-6 hidden min-h-12 w-full items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand-hover)] px-4 text-center font-bold text-white hover:bg-[var(--color-brand)] focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] lg:flex"
            >
              Đặt các món đã chọn
            </Link>
          ) : (
            <p className="mt-6 hidden rounded-lg bg-[var(--color-brand-soft)] p-3 text-center lg:block">
              Tích chọn món muốn mua.
            </p>
          )}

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
      <section
        aria-label="Đặt hàng từ giỏ"
        className="thanh-gio-hang fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-30 border-t border-[var(--color-border)] bg-white px-3 py-2 shadow-[0_-4px_12px_rgb(0_0_0/0.08)] lg:hidden"
      >
        <div className="mx-auto grid max-w-xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <p className="min-w-0 text-sm leading-tight" aria-live="polite">
            {chosenQuantity ? (
              <>
                <span>Tiền hàng · {chosenQuantity} món</span>
                <strong className="block break-words text-base text-[var(--color-brand-hover)]">{formatVND(subtotal)}</strong>
              </>
            ) : 'Tích chọn món muốn mua.'}
          </p>
          {checkoutHref ? (
            <Link href={checkoutHref} aria-label="Đặt các món đã chọn"
              className="flex min-h-12 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand-hover)] px-5 font-bold text-white focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]">
              Đặt hàng
            </Link>
          ) : (
            <button type="button" disabled
              className="min-h-12 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] px-5 font-bold text-[var(--color-muted)]">
              Đặt hàng
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
