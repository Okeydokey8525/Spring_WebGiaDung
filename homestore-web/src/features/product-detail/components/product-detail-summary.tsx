'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { PublicProductDetail, PublicProductVariant } from '@/features/catalog/model/public-product';
import type { CatalogItem } from '@/features/catalog/model/catalog-item';
import { formatVND, formatPriceRange } from '@/lib/format-currency';
import { useCart } from '@/features/cart/context/cart-context';
import { WishlistButton } from '@/features/wishlist/components/wishlist-button';

export type ProductDetailItem = PublicProductDetail | CatalogItem;

interface ProductDetailSummaryProps {
  item: ProductDetailItem;
  selectedVariant?: PublicProductVariant | null;
  onSelectVariant?: (variant: PublicProductVariant) => void;
  quantity?: number;
  onQuantityChange?: (qty: number) => void;
}

function isPublicProductDetail(
  item: ProductDetailItem
): item is PublicProductDetail {
  return typeof (item as PublicProductDetail).category === 'object';
}

export function ProductDetailSummary({
  item,
  selectedVariant,
  onSelectVariant,
  quantity = 1,
  onQuantityChange,
}: ProductDetailSummaryProps) {
  const router = useRouter();
  const { addToCart } = useCart();

  const [isAdding, setIsAdding] = useState(false);
  const [addSuccess, setAddSuccess] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const isPublic = isPublicProductDetail(item);
  const categoryName = isPublic ? item.category?.name : item.categoryLabel;
  const categorySlug = isPublic ? item.category?.slug : item.categoryKey;
  const brandName = isPublic ? item.brand?.name : undefined;

  const variants = isPublic && item.variants ? item.variants : [];
  const priceRange = isPublic ? item.priceRange : null;

  // Active pricing calculation
  const currentPrice = selectedVariant ? selectedVariant.price : null;
  const currentCompareAtPrice = selectedVariant ? selectedVariant.compareAtPrice : null;
  const isInStock = selectedVariant ? selectedVariant.inStock : (isPublic ? item.inStock !== false : true);
  const availableQty = selectedVariant ? selectedVariant.availableQuantity : null;
  const sku = selectedVariant ? selectedVariant.sku : null;

  const discountPercent =
    currentPrice && currentCompareAtPrice && currentCompareAtPrice > currentPrice
      ? Math.round(((currentCompareAtPrice - currentPrice) / currentCompareAtPrice) * 100)
      : null;

  const handleAddToCart = async () => {
    if (!selectedVariant) {
      setActionError('Vui lòng chọn một phiên bản sản phẩm');
      return;
    }

    try {
      setIsAdding(true);
      setActionError(null);
      await addToCart(selectedVariant.id, quantity);
      setAddSuccess(true);
      setTimeout(() => setAddSuccess(false), 3000);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Không thể thêm vào giỏ hàng');
    } finally {
      setIsAdding(false);
    }
  };

  const handleBuyNow = async () => {
    if (!selectedVariant) {
      setActionError('Vui lòng chọn một phiên bản sản phẩm');
      return;
    }

    try {
      setIsAdding(true);
      setActionError(null);
      await addToCart(selectedVariant.id, quantity);
      router.push('/cart');
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Không thể đặt mua');
      setIsAdding(false);
    }
  };

  return (
    <section className="flex h-full flex-col justify-center">
      {/* Category & Brand Badges */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {categoryName && (
          <Link
            href={`/products?category=${categorySlug ?? ''}`}
            className="inline-flex min-h-9 items-center rounded-[var(--radius-pill)] bg-[var(--color-brand-soft)] px-3.5 text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-brand-hover)] transition-colors hover:bg-[var(--color-brand-hover)] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
          >
            {categoryName}
          </Link>
        )}
        {brandName && (
          <span className="inline-flex min-h-9 items-center rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-brand)]">
            {brandName}
          </span>
        )}
      </div>

      {/* Product Title */}
      <h1 className="max-w-2xl font-editorial text-4xl font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--color-brand-hover)] sm:text-5xl lg:text-[3.5rem]">
        {item.name}
      </h1>

      {/* Short Description */}
      {item.shortDescription && (
        <p className="mt-4 max-w-xl text-base leading-7 text-[var(--color-muted)] sm:text-lg sm:leading-8">
          {item.shortDescription}
        </p>
      )}

      {/* Pricing & Stock Status Section */}
      <div className="mt-6 rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm">
        <div className="flex flex-wrap items-baseline gap-3">
          <div className="text-3xl font-bold tracking-tight text-[var(--color-brand-hover)]">
            {currentPrice !== null
              ? formatVND(currentPrice)
              : formatPriceRange(priceRange)}
          </div>

          {currentCompareAtPrice && currentPrice && currentCompareAtPrice > currentPrice && (
            <div className="text-lg text-[var(--color-muted)] line-through">
              {formatVND(currentCompareAtPrice)}
            </div>
          )}

          {discountPercent !== null && (
            <span className="rounded-[var(--radius-pill)] bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-600 border border-rose-200">
              Tiết kiệm {discountPercent}%
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--color-muted)]">
          {sku && (
            <div>
              Mã SKU: <span className="font-mono font-semibold text-[var(--color-primary)]">{sku}</span>
            </div>
          )}
          <div>
            Tình trạng:{' '}
            {isInStock ? (
              <span className="font-semibold text-emerald-600">
                Còn hàng {availableQty !== null ? `(${availableQty} có sẵn)` : ''}
              </span>
            ) : (
              <span className="font-semibold text-rose-600">Tạm hết hàng</span>
            )}
          </div>
        </div>
      </div>

      {/* Variant Selector */}
      {variants.length > 0 && (
        <div className="mt-6">
          <label className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-muted)]">
            Chọn phiên bản ({variants.length} lựa chọn)
          </label>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {variants.map((v) => {
              const isSelected = selectedVariant?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVariant?.(v)}
                  className={`flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] border px-4 py-2 text-sm font-semibold transition-all ${
                    isSelected
                      ? 'border-[var(--color-brand-hover)] bg-[var(--color-brand-soft)] text-[var(--color-brand-hover)] shadow-sm ring-1 ring-[var(--color-brand-hover)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] hover:border-[var(--color-brand)] hover:bg-[var(--color-surface-subtle)]'
                  } ${!v.inStock ? 'opacity-60' : ''}`}
                >
                  <span>{v.title}</span>
                  <span className="text-xs font-bold text-[var(--color-brand)]">
                    {formatVND(v.price)}
                  </span>
                  {!v.inStock && (
                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                      Hết
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Error or Success feedback */}
      {actionError && (
        <div className="mt-4 rounded-[var(--radius-control)] border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
          {actionError}
        </div>
      )}

      {addSuccess && (
        <div className="mt-4 flex items-center justify-between rounded-[var(--radius-control)] border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 animate-in fade-in duration-200">
          <span>✓ Đã thêm sản phẩm vào giỏ hàng thành công!</span>
          <Link href="/cart" className="underline font-bold hover:text-emerald-950">
            Xem giỏ hàng →
          </Link>
        </div>
      )}

      {/* Quantity & CTA Buttons */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex h-12 w-32 items-center justify-between rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3">
          <button
            type="button"
            disabled={quantity <= 1 || isAdding}
            onClick={() => onQuantityChange?.(Math.max(1, quantity - 1))}
            className="flex h-7 w-7 items-center justify-center rounded text-base font-bold text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] disabled:opacity-30"
            aria-label="Giảm số lượng"
          >
            -
          </button>
          <span className="font-semibold text-[var(--color-primary)]">{quantity}</span>
          <button
            type="button"
            disabled={(availableQty !== null && quantity >= availableQty) || isAdding}
            onClick={() => onQuantityChange?.(quantity + 1)}
            className="flex h-7 w-7 items-center justify-center rounded text-base font-bold text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] disabled:opacity-30"
            aria-label="Tăng số lượng"
          >
            +
          </button>
        </div>

        <button
          type="button"
          disabled={!isInStock || isAdding}
          onClick={handleAddToCart}
          className="flex h-12 flex-1 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand-hover)] px-6 text-sm font-bold text-white shadow-sm transition-all hover:bg-[var(--color-brand)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isAdding ? 'Đang thêm...' : isInStock ? 'Thêm vào giỏ hàng' : 'Tạm hết hàng'}
        </button>

        <button
          type="button"
          disabled={!isInStock || isAdding}
          onClick={handleBuyNow}
          className="flex h-12 flex-1 items-center justify-center rounded-[var(--radius-control)] border border-[var(--color-brand-hover)] bg-transparent px-6 text-sm font-bold text-[var(--color-brand-hover)] transition-all hover:bg-[var(--color-brand-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Mua ngay
        </button>

        <WishlistButton
          item={{
            id: item.id,
            slug: item.slug,
            name: item.name,
            thumbnailUrl: isPublic ? (item.media?.find((m) => m.isPrimary)?.url || item.media?.[0]?.url) : undefined,
            price: currentPrice,
            inStock: isInStock,
            categoryName: isPublic ? item.category?.name : item.categoryLabel,
          }}
          size="lg"
        />
      </div>
    </section>
  );
}
