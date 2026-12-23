'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/features/cart/context/cart-context';
import { rememberRecentOrder, submitCheckout } from '@/features/order/data/order-api';
import type { PaymentMethod } from '@/features/order/model/order';
import { formatVND } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';
import { ShoppingBagIcon } from '@/components/layout/site-icons';

/** crypto.randomUUID() is missing on plain http, e.g. when a phone opens the dev server over Wi-Fi. */
function createCheckoutKey(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
}

export function CheckoutForm() {
  const router = useRouter();
  const { cart, itemCount, subtotal, isLoading, refreshCart } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingProvince, setShippingProvince] = useState('');
  const [shippingWard, setShippingWard] = useState('');
  const [shippingAddressLine1, setShippingAddressLine1] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');

  const checkoutKey = useRef<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const items = cart?.items || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMessage('Vui lòng nhập đầy đủ thông tin người nhận (họ tên, số điện thoại).');
      return;
    }

    if (!shippingAddressLine1.trim() || !shippingWard.trim() || !shippingProvince.trim()) {
      setErrorMessage('Vui lòng nhập đầy đủ địa chỉ giao hàng (tỉnh/thành, phường/xã, địa chỉ chi tiết).');
      return;
    }

    try {
      setIsSubmitting(true);
      checkoutKey.current ??= createCheckoutKey();
      const order = await submitCheckout({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim() || undefined,
        customerPhone: customerPhone.trim(),
        shippingProvince: shippingProvince.trim(),
        shippingWard: shippingWard.trim(),
        shippingAddressLine1: shippingAddressLine1.trim(),
        orderNotes: orderNotes.trim() || undefined,
        paymentMethod,
        checkoutKey: checkoutKey.current,
        expectedSubtotal: subtotal,
      });

      rememberRecentOrder(order.orderNumber, order.customerPhone);
      router.push(`/orders/${order.orderNumber}`);
      void refreshCart();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Đã có lỗi xảy ra khi đặt hàng.');
      void refreshCart();
      setIsSubmitting(false);
    }
  };

  if (isLoading && !cart) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-[var(--color-brand)] border-r-transparent" />
          <p className="mt-3 text-sm text-[var(--color-muted)]">Đang tải thông tin thanh toán...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0 && !isSubmitting) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-subtle)]">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand-hover)]">
          <ShoppingBagIcon aria-hidden="true" width={28} height={28} />
        </div>
        <h2 className="text-2xl font-semibold text-[var(--color-primary)]">
          Giỏ hàng của bạn đang trống
        </h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-[var(--color-muted)]">
          Vui lòng thêm sản phẩm vào giỏ hàng trước khi thực hiện thanh toán.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-6 py-2.5 font-semibold text-white transition-colors hover:bg-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
        >
          Xem danh mục sản phẩm →
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12 lg:items-start">
      {/* Left Column: Form Fields */}
      <div className="space-y-6 lg:col-span-7">
        {/* Customer Information */}
        <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)]">
          <h2 className="font-editorial text-xl font-semibold text-[var(--color-brand-hover)]">
            1. Thông tin người nhận
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
                Họ và tên <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ví dụ: Nguyễn Văn A"
                className="mt-1.5 h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
                Email (không bắt buộc)
              </label>
              <input
                type="email"
                autoComplete="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="email@example.com"
                className="mt-1.5 h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
                Số điện thoại <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                autoComplete="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Shop sẽ gọi số này để xác nhận"
                className="mt-1.5 h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
            </div>
          </div>
        </div>

        {/* Shipping Address */}
        <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)]">
          <h2 className="font-editorial text-xl font-semibold text-[var(--color-brand-hover)]">
            2. Địa chỉ giao hàng
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
                Tỉnh / Thành phố <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={shippingProvince}
                onChange={(e) => setShippingProvince(e.target.value)}
                placeholder="Ví dụ: Thanh Hóa"
                className="mt-1.5 h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
                Phường / Xã <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={shippingWard}
                onChange={(e) => setShippingWard(e.target.value)}
                placeholder="Ví dụ: Xã Quảng Lợi"
                className="mt-1.5 h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
                Địa chỉ chi tiết (thôn/xóm, số nhà, đường) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={shippingAddressLine1}
                onChange={(e) => setShippingAddressLine1(e.target.value)}
                placeholder="Ví dụ: Thôn 3, gần nhà văn hóa"
                className="mt-1.5 h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
                Ghi chú giao hàng (Tùy chọn)
              </label>
              <textarea
                rows={2}
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi đến..."
                className="mt-1.5 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
              />
            </div>
          </div>
        </div>

        {/* Payment Method */}
        <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)]">
          <h2 className="font-editorial text-xl font-semibold text-[var(--color-brand-hover)]">
            3. Phương thức thanh toán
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
                  className="h-4 w-4 text-[var(--color-brand)] focus:ring-[var(--color-brand)]"
                />
                <div>
                  <div className="text-sm font-semibold text-[var(--color-primary)]">
                    Thanh toán khi nhận hàng (COD)
                  </div>
                  <div className="text-xs text-[var(--color-muted)]">
                    Thanh toán tiền mặt cho nhân viên giao hàng khi nhận sản phẩm
                  </div>
                </div>
              </div>
              <span className="text-lg font-bold text-[var(--color-brand)]">💵</span>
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
                  className="h-4 w-4 text-[var(--color-brand)] focus:ring-[var(--color-brand)]"
                />
                <div>
                  <div className="text-sm font-semibold text-[var(--color-primary)]">
                    Chuyển khoản ngân hàng
                  </div>
                  <div className="text-xs text-[var(--color-muted)]">
                    Shop gửi số tài khoản khi gọi xác nhận đơn
                  </div>
                </div>
              </div>
              <span className="text-lg font-bold text-[var(--color-brand)]">🏦</span>
            </label>
          </div>
        </div>
      </div>

      {/* Right Column: Order Summary */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)]">
          <h2 className="font-editorial text-xl font-semibold text-[var(--color-brand-hover)]">
            Đơn hàng ({itemCount} sản phẩm)
          </h2>

          {/* Items Preview */}
          <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3 border-b border-[var(--color-border)] pb-3">
                <div className="relative aspect-square h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-[var(--color-surface-subtle)]">
                  {item.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={pictureAt(item.thumbnailUrl, 200)} alt={item.productName} className="h-full w-full object-cover" />
                  ) : null}
                  <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-bl bg-[var(--color-brand-hover)] px-1 text-xs font-bold text-white">
                    x{item.quantity}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="line-clamp-1 text-xs font-semibold text-[var(--color-primary)]">
                    {item.productName}
                  </div>
                  <div className="text-xs text-[var(--color-muted)]">
                    {item.variantTitle}
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-[var(--color-brand-hover)]">
                    {formatVND(item.lineTotal)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pricing Totals */}
          <div className="mt-5 space-y-2.5 divide-y divide-[var(--color-border)] text-sm">
            <div className="flex justify-between pt-1 text-[var(--color-muted)]">
              <span>Tạm tính</span>
              <span className="font-semibold text-[var(--color-primary)]">{formatVND(subtotal)}</span>
            </div>

            <div className="flex justify-between pt-2.5 text-[var(--color-muted)]">
              <span>Phí vận chuyển</span>
              <span className="font-semibold text-[var(--color-primary)]">Shop báo khi xác nhận</span>
            </div>

            <div className="flex justify-between pt-2.5 text-base font-bold text-[var(--color-primary)]">
              <span>Tiền hàng (chưa gồm ship)</span>
              <span className="text-xl text-[var(--color-brand-hover)]">{formatVND(subtotal)}</span>
            </div>
          </div>

          {errorMessage && (
            <div role="alert" className="mt-4 rounded-[var(--radius-control)] border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-6 flex h-12 w-full items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand-hover)] px-6 font-bold text-white shadow-sm transition-all hover:bg-[var(--color-brand)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Đang xử lý đơn hàng...' : 'Xác nhận đặt hàng'}
          </button>

          <div className="mt-4 text-center">
            <Link href="/cart" className="text-xs font-semibold text-[var(--color-brand)] hover:underline">
              ← Quay lại chỉnh sửa giỏ hàng
            </Link>
          </div>
        </div>
      </div>
    </form>
  );
}
