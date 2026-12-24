'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ContactButtons } from '@/components/layout/contact-buttons';
import { BasketIcon, PhoneIcon } from '@/components/layout/site-icons';
import { CartBadge } from '@/features/cart/components/cart-badge';
import { useCart } from '@/features/cart/context/cart-context';
import type {
  PublicProductDetail,
  PublicProductVariant,
} from '@/features/catalog/model/public-product';
import { DiscountTag } from '@/features/promotions/components/discount-tag';
import { timeLeft } from '@/features/promotions/model/promotion';
import { useOrderingOpen } from '@/features/shop/context/ordering-context';
import { WishlistButton } from '@/features/wishlist/components/wishlist-button';
import { hasContact, type ShopContact } from '@/lib/config/shop';
import { formatVND } from '@/lib/format-currency';
import { cn } from '@/lib/utils/cn';
import { ProductMediaPanel } from './product-media-panel';

const FEW_LEFT = 5;
const MAX_QUANTITY = 99;

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2';
const addClass = `rounded-[var(--radius-control)] bg-[var(--color-sun)] font-bold text-[var(--color-brand-hover)] hover:bg-[#ffc71f] aria-disabled:opacity-70 ${focusRing}`;
const buyClass = `rounded-[var(--radius-control)] bg-[var(--color-price)] font-bold text-white hover:bg-[#9d1a35] aria-disabled:opacity-70 ${focusRing}`;

function stockText(variant: PublicProductVariant): string {
  if (!variant.inStock) return 'Tạm hết hàng';
  const left = variant.availableQuantity;
  return left > 0 && left <= FEW_LEFT ? `Chỉ còn ${left} món` : 'Còn hàng';
}

export function ProductDetailClient({
  product,
  contact,
}: {
  product: PublicProductDetail;
  contact: ShopContact;
}) {
  const router = useRouter();
  const { addToCart } = useCart();
  const isOrderingOpen = useOrderingOpen();
  const variants = product.variants ?? [];
  const media = product.media ?? [];

  const [variant, setVariant] = useState<PublicProductVariant | undefined>(
    variants.find((candidate) => candidate.inStock) ?? variants[0]
  );
  const [mediaIndex, setMediaIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [addedQuantity, setAddedQuantity] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const messageTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(messageTimer.current), []);

  const canBuy = Boolean(
    isOrderingOpen && variant?.inStock && variant.price > 0
  );
  // Hàng cho đặt trước vẫn mua được khi kho về 0, nên lúc đó không chặn theo số trong kho.
  const maxQuantity =
    variant && variant.availableQuantity > 0
      ? Math.min(variant.availableQuantity, MAX_QUANTITY)
      : MAX_QUANTITY;

  const chooseVariant = (next: PublicProductVariant) => {
    setVariant(next);
    setQuantity(1);
    setAddedQuantity(0);
    setError(null);
    const index = media.findIndex((item) => item.variantId === next.id);
    if (index >= 0) setMediaIndex(index);
  };

  const add = async (thenOpenCart: boolean) => {
    if (isAdding || !variant) return;
    window.clearTimeout(messageTimer.current);
    setIsAdding(true);
    setAddedQuantity(0);
    setError(null);
    try {
      await addToCart(variant.id, quantity);
      if (thenOpenCart) {
        router.push('/cart');
        return;
      }
      setAddedQuantity(quantity);
      messageTimer.current = window.setTimeout(() => setAddedQuantity(0), 6000);
    } catch (cause) {
      setError(
        cause instanceof TypeError || !(cause instanceof Error)
          ? 'Mạng đang chậm, bấm lại giúp shop.'
          : cause.message
      );
    }
    setIsAdding(false);
  };

  const message = (
    <>
      {error}
      {addedQuantity > 0 && (
        <>
          Đã thêm {addedQuantity} món vào giỏ.{' '}
          <Link
            href="/cart"
            className="inline-flex min-h-11 items-center font-bold underline"
          >
            Xem giỏ hàng
          </Link>
        </>
      )}
    </>
  );
  const messageClass = cn(
    'rounded-[var(--radius-control)] px-3.5 py-1.5 font-medium empty:hidden',
    error ? 'bg-[var(--color-accent-warm)]' : 'bg-[var(--color-brand-soft)]'
  );

  return (
    <div className="mt-1 grid gap-5 lg:mt-2 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-12">
      <ProductMediaPanel
        product={product}
        activeIndex={mediaIndex}
        onActiveIndexChange={setMediaIndex}
      />

      <div>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-balance break-words text-[25px] font-bold leading-[1.25] text-[var(--color-brand-hover)] lg:text-[36px]">
            {product.name}
          </h1>
          <WishlistButton
            size="lg"
            className="shrink-0"
            item={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              thumbnailUrl: (media.find((item) => item.isPrimary) ?? media[0])
                ?.url,
              price: variant?.price ?? null,
              inStock: variant?.inStock ?? false,
              categoryName: product.category?.name,
            }}
          />
        </div>

        <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
          <span className="font-editorial text-[40px] font-extrabold leading-[1.1] text-[var(--color-price)] lg:text-[52px]">
            {variant && variant.price > 0
              ? formatVND(variant.price)
              : 'Liên hệ'}
          </span>
          {variant?.compareAtPrice && variant.compareAtPrice > variant.price ? (
            <s className="text-lg text-[var(--color-muted)]">
              <span className="sr-only">Giá cũ </span>
              {formatVND(variant.compareAtPrice)}
            </s>
          ) : null}
          <DiscountTag
            percent={variant?.discountPercent}
            className="self-center"
          />
        </p>
        {variant?.compareAtPrice && variant.compareAtPrice > variant.price ? (
          <p className="text-[17px] font-medium">
            Rẻ hơn {formatVND(variant.compareAtPrice - variant.price)}.
            {variant.discountEndsOn && ` ${timeLeft(variant.discountEndsOn)}.`}
          </p>
        ) : null}

        <p
          className={cn(
            'mt-1 font-bold',
            variant?.inStock
              ? 'text-[var(--color-success)]'
              : 'text-[var(--color-price)]'
          )}
        >
          {variant ? stockText(variant) : 'Tạm hết hàng'}
        </p>

        {product.shortDescription && (
          <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed">
            {product.shortDescription}
          </p>
        )}

        {variants.length > 1 && (
          <fieldset className="mt-5">
            <legend className="mb-2 font-bold">Chọn loại</legend>
            <div className="flex flex-wrap gap-2.5">
              {variants.map((option) => (
                <label
                  key={option.id}
                  className="grid min-h-14 cursor-pointer content-center rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] px-4 py-1.5 hover:border-[var(--color-brand)] has-checked:border-[var(--color-brand)] has-checked:bg-[var(--color-brand-soft)] has-focus-visible:ring-3 has-focus-visible:ring-[var(--color-focus-ring)] has-focus-visible:ring-offset-2"
                >
                  <input
                    type="radio"
                    name="loai"
                    className="sr-only"
                    checked={option.id === variant?.id}
                    onChange={() => chooseVariant(option)}
                  />
                  <span className="font-bold leading-tight">
                    {option.title}
                  </span>
                  <span className="text-[15px] text-[var(--color-muted)]">
                    {option.inStock ? formatVND(option.price) : 'Tạm hết'}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {canBuy && (
          <div className="mt-5 flex items-center gap-4">
            <span className="font-bold" id="so-luong">
              Số lượng
            </span>
            <div
              role="group"
              aria-labelledby="so-luong"
              className="grid grid-cols-[52px_52px_52px] items-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] text-center"
            >
              <button
                type="button"
                aria-label="Bớt một"
                disabled={quantity <= 1}
                onClick={() => setQuantity(quantity - 1)}
                className={`h-12 text-2xl font-bold text-[var(--color-brand)] disabled:opacity-35 ${focusRing}`}
              >
                −
              </button>
              <output aria-live="polite" className="text-lg font-bold">
                {quantity}
              </output>
              <button
                type="button"
                aria-label="Thêm một"
                disabled={quantity >= maxQuantity}
                onClick={() => setQuantity(quantity + 1)}
                className={`h-12 text-2xl font-bold text-[var(--color-brand)] disabled:opacity-35 ${focusRing}`}
              >
                +
              </button>
            </div>
          </div>
        )}

        {canBuy && (
          <div className="mt-5 hidden max-w-xl lg:block">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-disabled={isAdding}
                onClick={() => add(false)}
                className={`min-h-14 px-5 text-[17px] ${addClass}`}
              >
                Thêm vào giỏ
              </button>
              <button
                type="button"
                aria-disabled={isAdding}
                onClick={() => add(true)}
                className={`min-h-14 px-5 text-[17px] ${buyClass}`}
              >
                Mua ngay
              </button>
            </div>
            <div role="status" className={cn(messageClass, 'mt-3')}>
              {message}
            </div>
          </div>
        )}

        {hasContact(contact) && (
          // Lúc shop không nhận đơn trên web, thanh dưới của điện thoại đã có sẵn hai nút này.
          <div
            className={cn('mt-6 max-w-xl', !isOrderingOpen && 'max-lg:hidden')}
          >
            <p className="mb-2 font-bold">
              {canBuy
                ? 'Hỏi thêm về món này'
                : variant?.inStock
                  ? 'Gọi hoặc nhắn shop để mua món này'
                  : 'Hỏi shop khi nào có hàng'}
            </p>
            <ContactButtons contact={contact} callColor="green" />
          </div>
        )}
      </div>

      {!isOrderingOpen && hasContact(contact) && (
        <div className="thanh-mua fixed inset-x-0 bottom-0 z-30 bg-[var(--color-brand-hover)] pb-[env(safe-area-inset-bottom)] lg:hidden">
          <div
            className="dan-lan-nho absolute inset-x-0 -top-3 h-3"
            aria-hidden="true"
          />
          <ContactButtons contact={contact} className="px-3 py-2" />
        </div>
      )}
      {isOrderingOpen && (
        <div className="thanh-mua fixed inset-x-0 bottom-0 z-30 bg-[var(--color-brand-hover)] pb-[env(safe-area-inset-bottom)] text-[#cfe3d9] lg:hidden">
          <div
            className="dan-lan-nho absolute inset-x-0 -top-3 h-3"
            aria-hidden="true"
          />
          <div
            role="status"
            className={cn(
              messageClass,
              'mx-3 mt-2.5 text-[var(--color-primary)]'
            )}
          >
            {message}
          </div>
          <div className="flex h-[72px] items-center gap-2 px-2">
            <Link
              href="/cart"
              className="flex min-h-14 w-[58px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] text-[13px] font-semibold focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-sun)]"
            >
              <span className="relative">
                <BasketIcon width={25} height={25} />
                <CartBadge />
              </span>
              Giỏ hàng
            </Link>
            {contact.callHref && (
              <a
                href={contact.callHref}
                className="flex min-h-14 w-[54px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] text-[13px] font-semibold focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-sun)]"
              >
                <PhoneIcon width={25} height={25} />
                Gọi
              </a>
            )}
            {canBuy ? (
              <>
                <button
                  type="button"
                  aria-disabled={isAdding}
                  onClick={() => add(false)}
                  className={`min-h-[52px] flex-1 px-1 leading-tight ${addClass}`}
                >
                  Thêm vào giỏ
                </button>
                <button
                  type="button"
                  aria-disabled={isAdding}
                  onClick={() => add(true)}
                  className={`min-h-[52px] flex-1 px-1 leading-tight ${buyClass}`}
                >
                  Mua ngay
                </button>
              </>
            ) : (
              <p className="flex-1 text-center font-bold text-white">
                {variant?.inStock ? 'Hỏi shop để biết giá' : 'Tạm hết hàng'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
