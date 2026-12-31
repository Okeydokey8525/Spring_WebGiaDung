'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/features/cart/context/cart-context';
import {
  rememberRecentOrder,
  submitCheckout,
} from '@/features/order/data/order-api';
import type {
  BuyNow,
  DeliveryPoint,
  PaymentMethod,
} from '@/features/order/model/order';
import { formatVND } from '@/lib/format-currency';
import { isVietnamesePhone, normalizeVietnamesePhone } from '@/lib/utils/vietnamese-phone';
import { ShoppingBagIcon } from '@/components/layout/site-icons';
import { CartPicture } from '@/features/cart/components/cart-picture';
import { useDirectItem } from '../use-direct-item';
import { DirectItem } from './direct-item';
import { DeliveryMap } from './delivery-map';

/** crypto.randomUUID() is missing on plain http, e.g. when a phone opens the dev server over Wi-Fi. */
function createCheckoutKey(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
}

export function CheckoutForm({
  buyNow,
  cartItemIds,
}: {
  buyNow?: BuyNow;
  cartItemIds: number[];
}) {
  const router = useRouter();
  const { cart, isLoading, refreshCart } = useCart();
  const [quantity, setQuantity] = useState(buyNow?.quantity ?? 1);
  const direct = useDirectItem(buyNow && { ...buyNow, quantity });
  const purchase = buyNow ? direct.purchase : cart;
  const items =
    purchase?.items.filter(({ id }) => buyNow || cartItemIds.includes(id)) ??
    [];
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const changedSelection =
    !buyNow &&
    (items.length !== cartItemIds.length ||
      items.some((item) => !item.inStock));
  const refresh = buyNow ? direct.refresh : refreshCart;

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [checkPhone, setCheckPhone] = useState(false);
  const phoneInput = useRef<HTMLInputElement>(null);
  const [shippingProvince, setShippingProvince] = useState('');
  const [shippingWard, setShippingWard] = useState('');
  const [shippingAddressLine1, setShippingAddressLine1] = useState('');
  const [deliveryPoint, setDeliveryPoint] = useState<DeliveryPoint>();
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');

  const checkoutKey = useRef<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const normalizedPhone = normalizeVietnamesePhone(customerPhone);
  const validPhone = isVietnamesePhone(normalizedPhone);
  const phoneError = checkPhone && !validPhone
    ? customerPhone.trim()
      ? 'Số điện thoại không hợp lệ. Ví dụ 0901234567.'
      : 'Nhập số điện thoại người nhận.'
    : null;

  // Vừa đổi số lượng, tiền chưa kịp tính lại.
  const isOutdated = Boolean(buyNow && purchase && itemCount !== quantity);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isOutdated || changedSelection || items.length === 0)
      return;
    setErrorMessage(null);

    if (!validPhone) {
      setCheckPhone(true);
      phoneInput.current?.focus({ preventScroll: true });
      phoneInput.current?.scrollIntoView({ block: 'center' });
      return;
    }

    if (!customerName.trim()) {
      setErrorMessage('Vui lòng nhập họ tên người nhận.');
      return;
    }

    if (
      !shippingAddressLine1.trim() ||
      !shippingWard.trim() ||
      !shippingProvince.trim()
    ) {
      setErrorMessage(
        'Vui lòng nhập đầy đủ địa chỉ giao hàng (tỉnh/thành, phường/xã, địa chỉ chi tiết).'
      );
      return;
    }

    try {
      setIsSubmitting(true);
      checkoutKey.current ??= createCheckoutKey();
      const order = await submitCheckout({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim() || undefined,
        customerPhone: normalizedPhone,
        shippingProvince: shippingProvince.trim(),
        shippingWard: shippingWard.trim(),
        shippingAddressLine1: shippingAddressLine1.trim(),
        orderNotes: orderNotes.trim() || undefined,
        paymentMethod,
        checkoutKey: checkoutKey.current,
        expectedSubtotal: subtotal,
        buyNow: buyNow && { ...buyNow, quantity },
        cartItemIds: buyNow ? undefined : cartItemIds,
        deliveryPoint,
      });

      rememberRecentOrder(order.orderNumber, order.customerPhone);
      router.push(`/orders/${order.orderNumber}`);
      if (!buyNow) void refreshCart();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Đã có lỗi xảy ra khi đặt hàng.'
      );
      void refresh();
      setIsSubmitting(false);
    }
  };

  if (buyNow ? !purchase && !direct.error : isLoading && !cart) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-[var(--color-brand)] border-r-transparent" />
          <p className="mt-3 text-sm text-[var(--color-muted)]">
            Đang tải thông tin thanh toán...
          </p>
        </div>
      </div>
    );
  }

  if ((items.length === 0 || changedSelection) && !isSubmitting) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-subtle)]">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand-hover)]">
          <ShoppingBagIcon aria-hidden="true" width={28} height={28} />
        </div>
        <h2 className="text-2xl font-semibold text-[var(--color-primary)]">
          {direct.error ??
            (cartItemIds.length > 0
              ? 'Các món đã chọn vừa thay đổi'
              : 'Chưa chọn món để đặt')}
        </h2>
        {!buyNow && (
          <p className="mt-2 max-w-md text-sm leading-6 text-[var(--color-muted)]">
            Về giỏ hàng để kiểm tra và tích chọn các món muốn mua.
          </p>
        )}
        <Link
          href={buyNow ? '/products' : '/cart'}
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-6 py-2.5 font-semibold text-white transition-colors hover:bg-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
        >
          {buyNow ? 'Xem hàng trong shop' : 'Về giỏ hàng'}
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-8 lg:grid-cols-12 lg:items-start"
    >
      {/* Left Column: Form Fields */}
      <div className="space-y-6 lg:col-span-7">
        {buyNow && items[0] && (
          <DirectItem
            item={items[0]}
            quantity={quantity}
            onQuantityChange={setQuantity}
          />
        )}
        {/* Customer Information */}
        <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6">
          <h2 className="font-editorial text-2xl font-bold text-[var(--color-brand-hover)]">
            Người nhận
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="dat-ten" className="block font-semibold">
                Họ và tên <span className="text-[var(--color-price)]">*</span>
              </label>
              <input
                id="dat-ten"
                autoComplete="name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ví dụ: Nguyễn Văn A"
                className="mt-1.5 h-12 w-full rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
            </div>

            <div>
              <label
                htmlFor="dat-so-dien-thoai"
                className="block font-semibold"
              >
                Số điện thoại{' '}
                <span className="text-[var(--color-price)]">*</span>
              </label>
              <input
                ref={phoneInput}
                id="dat-so-dien-thoai"
                type="tel"
                autoComplete="tel"
                aria-required="true"
                aria-invalid={Boolean(phoneError) || undefined}
                aria-describedby={phoneError ? 'dat-so-dien-thoai-loi' : undefined}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                onBlur={() => { if (customerPhone.trim()) setCheckPhone(true); }}
                placeholder="Shop sẽ gọi số này để xác nhận"
                className="mt-1.5 h-12 w-full rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] aria-invalid:border-[var(--color-price)]"
              />
              {phoneError && (
                <p id="dat-so-dien-thoai-loi" role="alert" className="mt-1.5 text-sm font-medium text-[var(--color-price)]">
                  {phoneError}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="dat-email" className="block font-semibold">
                Email (không bắt buộc)
              </label>
              <input
                id="dat-email"
                type="email"
                autoComplete="email"
                aria-describedby="dat-email-huong-dan"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="email@example.com"
                className="mt-1.5 h-12 w-full rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
              <p id="dat-email-huong-dan" className="mt-1.5 text-sm text-[var(--color-primary)]">
                Nhập email để nhận mã đơn và hướng dẫn tra cứu.
              </p>
            </div>
          </div>
        </div>

        {/* Shipping Address */}
        <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6">
          <h2 className="font-editorial text-2xl font-bold text-[var(--color-brand-hover)]">
            Giao tới
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="dat-tinh" className="block font-semibold">
                Tỉnh, thành phố{' '}
                <span className="text-[var(--color-price)]">*</span>
              </label>
              <input
                id="dat-tinh"
                autoComplete="address-level1"
                type="text"
                required
                value={shippingProvince}
                onChange={(e) => setShippingProvince(e.target.value)}
                placeholder="Ví dụ: Thanh Hóa"
                className="mt-1.5 h-12 w-full rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
            </div>

            <div>
              <label htmlFor="dat-xa" className="block font-semibold">
                Xã, phường <span className="text-[var(--color-price)]">*</span>
              </label>
              <input
                id="dat-xa"
                autoComplete="address-level2"
                type="text"
                required
                value={shippingWard}
                onChange={(e) => setShippingWard(e.target.value)}
                placeholder="Ví dụ: Xã Quảng Lợi"
                className="mt-1.5 h-12 w-full rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="dat-dia-chi" className="block font-semibold">
                Địa chỉ: thôn, xóm, số nhà, đường{' '}
                <span className="text-[var(--color-price)]">*</span>
              </label>
              <input
                id="dat-dia-chi"
                autoComplete="street-address"
                type="text"
                required
                value={shippingAddressLine1}
                onChange={(e) => setShippingAddressLine1(e.target.value)}
                placeholder="Ví dụ: Thôn 3, gần nhà văn hóa"
                className="mt-1.5 h-12 w-full rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
            </div>

            <div className="sm:col-span-2">
              <DeliveryMap point={deliveryPoint} onChange={setDeliveryPoint} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="dat-ghi-chu" className="block font-semibold">
                Ghi chú (không bắt buộc)
              </label>
              <textarea
                id="dat-ghi-chu"
                rows={2}
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi đến..."
                className="mt-1.5 w-full rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] bg-[var(--color-canvas)] p-3 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
            </div>
          </div>
        </div>

        {/* Payment Method */}
        <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6">
          <h2 className="font-editorial text-2xl font-bold text-[var(--color-brand-hover)]">
            Trả tiền
          </h2>

          <div className="mt-4 space-y-3">
            <label
              className={`flex cursor-pointer items-center justify-between rounded-[var(--radius-surface)] border p-4 transition-all ${
                paymentMethod === 'COD'
                  ? 'border-[var(--color-brand-hover)] bg-[var(--color-brand-soft)] shadow-sm ring-1 ring-[var(--color-brand-hover)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)]'
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="h-5 w-5 shrink-0 accent-[var(--color-brand)] focus:ring-[var(--color-brand)]"
                />
                <div>
                  <div className="font-semibold text-[var(--color-primary)]">
                    Trả tiền khi nhận hàng
                  </div>
                  <div className="text-[15px] text-[var(--color-muted)]">
                    Nhận hàng rồi đưa tiền mặt cho người giao
                  </div>
                </div>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-center justify-between rounded-[var(--radius-surface)] border p-4 transition-all ${
                paymentMethod === 'BANK_TRANSFER'
                  ? 'border-[var(--color-brand-hover)] bg-[var(--color-brand-soft)] shadow-sm ring-1 ring-[var(--color-brand-hover)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)]'
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="BANK_TRANSFER"
                  checked={paymentMethod === 'BANK_TRANSFER'}
                  onChange={() => setPaymentMethod('BANK_TRANSFER')}
                  className="h-5 w-5 shrink-0 accent-[var(--color-brand)] focus:ring-[var(--color-brand)]"
                />
                <div>
                  <div className="font-semibold text-[var(--color-primary)]">
                    Chuyển khoản
                  </div>
                  <div className="text-[15px] text-[var(--color-muted)]">
                    Shop gọi chốt đơn xong thì số tài khoản hiện ở trang đơn
                    hàng
                  </div>
                </div>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* Right Column: Order Summary */}
      <div className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
        <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6">
          <h2 className="font-editorial text-2xl font-bold text-[var(--color-brand-hover)]">
            Đơn hàng ({itemCount} món)
          </h2>

          {/* Items Preview */}
          <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1 empty:hidden">
            {!buyNow &&
              items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 border-b border-[var(--color-border)] pb-3"
                >
                  <div className="relative aspect-square h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-[var(--color-surface-subtle)]">
                    <CartPicture
                      url={item.thumbnailUrl}
                      name={item.productName}
                    />
                    <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-bl bg-[var(--color-brand-hover)] px-1 text-[13px] font-bold text-white">
                      x{item.quantity}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 text-[15px] font-semibold leading-snug text-[var(--color-primary)]">
                      {item.productName}
                    </div>
                    <div className="text-[15px] text-[var(--color-muted)]">
                      {item.variantTitle}
                    </div>
                    <div className="mt-0.5 text-[15px] font-bold text-[var(--color-brand-hover)]">
                      {formatVND(item.lineTotal)}
                    </div>
                  </div>
                </div>
              ))}
          </div>

          {/* Pricing Totals */}
          <div className="mt-5 space-y-2.5 divide-y divide-[var(--color-border)]">
            <div className="flex justify-between gap-3 pb-2.5">
              <span>Phí ship</span>
              <span className="text-right font-semibold">
                Shop gọi báo khi chốt đơn
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-3 pt-2.5 text-base font-bold text-[var(--color-primary)]">
              <span>Tiền hàng, chưa gồm ship</span>
              <span className="font-editorial text-[29px] leading-none text-[var(--color-price)]">
                {formatVND(subtotal)}
              </span>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-[var(--radius-control)] bg-[var(--color-accent-warm)] p-3 font-medium"
            >
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || isOutdated}
            className="mt-6 flex h-14 w-full items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-price)] px-6 text-lg font-bold text-white hover:bg-[#9d1a35] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Đang đặt hàng…' : 'Đặt hàng'}
          </button>

          {!buyNow && (
            <div className="mt-4 text-center">
              <Link
                href="/cart"
                className="inline-flex min-h-11 items-center font-semibold text-[var(--color-brand)] hover:underline"
              >
                Quay lại sửa giỏ hàng
              </Link>
            </div>
          )}
          {buyNow && cart && cart.itemCount > 0 && (
            <p className="mt-4 text-[15px]">
              Đơn này chỉ có món ở trên. {cart.itemCount} món trong giỏ vẫn để
              nguyên.
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
