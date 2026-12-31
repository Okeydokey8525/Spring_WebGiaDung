'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ContactButtons } from '@/components/layout/contact-buttons';
import { BasketIcon, PhoneIcon } from '@/components/layout/site-icons';
import { CartBadge } from '@/features/cart/components/cart-badge';
import { useCart } from '@/features/cart/context/cart-context';
import { cartTarget, flyToCart } from '@/features/cart/fly-to-cart';
import type {
  PublicMedia,
  PublicProductDetail,
  PublicProductVariant,
} from '@/features/catalog/model/public-product';
import { buyNowHref, MAX_QUANTITY } from '@/features/checkout/model/buy-now';
import { DiscountTag } from '@/features/promotions/components/discount-tag';
import { timeLeft } from '@/features/promotions/model/promotion';
import { useOrderingOpen } from '@/features/shop/context/ordering-context';
import { WishlistButton } from '@/features/wishlist/components/wishlist-button';
import { hasContact, type ShopContact } from '@/lib/config/shop';
import { formatVND } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';
import { cn } from '@/lib/utils/cn';
import { ProductMediaPanel } from './product-media-panel';

const FEW_LEFT = 5;

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2';
const addClass = `rounded-[var(--radius-control)] bg-[var(--color-sun)] font-bold text-[var(--color-brand-hover)] hover:bg-[#ffc71f] aria-disabled:opacity-70 ${focusRing}`;
const buyClass = `rounded-[var(--radius-control)] bg-[var(--color-price)] font-bold text-white hover:bg-[#9d1a35] aria-disabled:opacity-70 ${focusRing}`;

function stockText(variant: PublicProductVariant): string {
  if (!variant.inStock) return 'Tạm hết hàng';
  const left = variant.availableQuantity;
  return left > 0 && left <= FEW_LEFT ? `Chỉ còn ${left} món` : 'Còn hàng';
}

/** Ảnh của loại đang chọn lúc mở trang đứng đầu, nên giá và ảnh khớp nhau ngay từ máy chủ. */
function withKindFirst(media: PublicMedia[], variantId: number): PublicMedia[] {
  const isOfKind = (item: PublicMedia) => item.variantId === variantId;
  return [
    ...media.filter(isOfKind),
    ...media.filter((item) => !isOfKind(item)),
  ];
}

export function ProductDetailClient({
  product,
  contact,
  linkedVariantId,
  children,
}: {
  product: PublicProductDetail;
  contact: ShopContact;
  /** Loại ghi trên đường dẫn (`?loai=`); không có loại đó thì bỏ qua. */
  linkedVariantId?: number;
  /** Các phần nằm dưới ảnh: cam kết, thông số, giới thiệu. */
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { addToCart } = useCart();
  const isOrderingOpen = useOrderingOpen();
  const variants = product.variants ?? [];
  const linked = variants.find(({ id }) => id === linkedVariantId);
  const [variant, setVariant] = useState<PublicProductVariant | undefined>(
    linked ?? variants.find((candidate) => candidate.inStock) ?? variants[0]
  );
  const [media] = useState(() => {
    const all = product.media ?? [];
    // Khách chưa chọn loại nào mà ảnh bìa là ảnh chung thì giữ ảnh bìa shop đã đặt.
    return variant && (linked || all[0]?.variantId)
      ? withKindFirst(all, variant.id)
      : all;
  });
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
    const own = media.findIndex((item) => item.variantId === next.id);
    const shared = media.findIndex((item) => !item.variantId);
    // Loại chưa có ảnh riêng thì về ảnh chung, đừng để ảnh loại khác đứng cạnh giá của loại này.
    if (own >= 0) setMediaIndex(own);
    else if (media[mediaIndex]?.variantId && shared >= 0) setMediaIndex(shared);
    // Để chép đường dẫn gửi Zalo, Facebook là mở đúng loại này.
    window.history.replaceState(null, '', `?loai=${next.id}`);
  };

  const buy = () => {
    if (variant) router.push(buyNowHref(variant.id, quantity));
  };

  const add = async () => {
    if (isAdding || !variant) return;
    window.clearTimeout(messageTimer.current);
    setIsAdding(true);
    setAddedQuantity(0);
    setError(null);
    try {
      await addToCart(variant.id, quantity);
      void flyToCart(document.querySelector('main [data-anh-mon]'));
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
    <div className="mt-1 grid gap-5 lg:mt-2 lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr] lg:gap-x-12 lg:gap-y-10">
      <div className="flex items-start justify-between gap-3 lg:col-span-2 lg:-mb-5">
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

      <ProductMediaPanel
        product={product}
        media={media}
        activeIndex={mediaIndex}
        onActiveIndexChange={setMediaIndex}
      />

      <div className="min-w-0 lg:sticky lg:top-28 lg:col-start-2 lg:row-span-2 lg:row-start-2 lg:self-start">
        <p className="flex flex-wrap items-baseline gap-x-3">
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
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {variants.map((option) => {
                const picture = media.find(
                  ({ variantId }) => variantId === option.id
                );
                return (
                  <label
                    key={option.id}
                    className="group relative flex min-h-[60px] cursor-pointer items-center gap-2.5 rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] py-1.5 pl-2.5 pr-3 hover:border-[var(--color-brand)] has-checked:border-[var(--color-brand)] has-checked:bg-[var(--color-brand-soft)] has-focus-visible:ring-3 has-focus-visible:ring-[var(--color-focus-ring)] has-focus-visible:ring-offset-2"
                  >
                    <input
                      type="radio"
                      name="loai"
                      className="sr-only"
                      checked={option.id === variant?.id}
                      onChange={() => chooseVariant(option)}
                    />
                    {picture && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pictureAt(picture.url, 200)}
                        alt=""
                        width={44}
                        height={44}
                        className="h-11 w-11 shrink-0 rounded-[6px] object-cover"
                      />
                    )}
                    <span className="min-w-0">
                      <span className="block break-words font-bold leading-tight">
                        {option.title}
                      </span>
                      <span className="block text-[15px] text-[var(--color-muted)]">
                        {!option.inStock
                          ? 'Tạm hết'
                          : option.price > 0
                            ? formatVND(option.price)
                            : 'Liên hệ'}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -top-0.5 hidden h-6 w-6 place-items-center rounded-bl-[var(--radius-control)] rounded-tr-[var(--radius-control)] bg-[var(--color-brand)] text-[15px] font-bold text-white group-has-checked:grid"
                    >
                      ✓
                    </span>
                  </label>
                );
              })}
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
                onClick={add}
                className={`min-h-14 px-5 text-[17px] ${addClass}`}
              >
                Thêm vào giỏ
              </button>
              <button
                type="button"
                onClick={buy}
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

      <div className="mt-5 min-w-0 lg:mt-0">{children}</div>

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
          {variant && (
            <p aria-live="polite" aria-atomic="true"
              className="gia-thanh-mua flex items-center justify-between gap-3 border-b border-white/20 px-3 py-2 text-sm">
              <span className="min-w-0 truncate">{variant.title}</span>
              <strong className="shrink-0 text-lg font-bold text-white">
                {variant.price > 0 ? formatVND(variant.price) : 'Liên hệ'}
              </strong>
            </p>
          )}
          <div className="flex h-[72px] items-center gap-2 px-2">
            <Link
              href="/cart"
              className="flex min-h-14 w-[58px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] text-[13px] font-semibold focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-sun)]"
            >
              <span className="relative" {...cartTarget}>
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
                  onClick={add}
                  className={`min-h-[52px] flex-1 px-1 leading-tight ${addClass}`}
                >
                  Thêm vào giỏ
                </button>
                <button
                  type="button"
                  onClick={buy}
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
