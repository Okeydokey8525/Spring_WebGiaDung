import React from 'react';
import Link from 'next/link';
import type { Order, OrderStatus, PaymentStatus } from '../model/order';
import { formatVND } from '@/lib/format-currency';

interface OrderDetailViewProps {
  order: Order;
}

function getOrderStatusBadge(status: OrderStatus) {
  switch (status) {
    case 'PENDING':
      return <span className="rounded-[var(--radius-pill)] bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">Đang chờ xử lý</span>;
    case 'CONFIRMED':
      return <span className="rounded-[var(--radius-pill)] bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">Đã xác nhận</span>;
    case 'PROCESSING':
      return <span className="rounded-[var(--radius-pill)] bg-purple-100 px-3 py-1 text-xs font-bold text-purple-800">Đang đóng gói</span>;
    case 'SHIPPED':
      return <span className="rounded-[var(--radius-pill)] bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">Đang vận chuyển</span>;
    case 'DELIVERED':
      return <span className="rounded-[var(--radius-pill)] bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">Đã giao hàng</span>;
    case 'CANCELLED':
      return <span className="rounded-[var(--radius-pill)] bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">Đã hủy</span>;
  }
}

function getPaymentStatusBadge(status: PaymentStatus) {
  switch (status) {
    case 'PENDING':
      return <span className="rounded-[var(--radius-pill)] bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 border border-amber-200">Chưa thanh toán</span>;
    case 'PAID':
      return <span className="rounded-[var(--radius-pill)] bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">Đã thanh toán</span>;
    case 'FAILED':
      return <span className="rounded-[var(--radius-pill)] bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 border border-rose-200">Thất bại</span>;
    case 'REFUNDED':
      return <span className="rounded-[var(--radius-pill)] bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700 border border-gray-300">Đã hoàn tiền</span>;
  }
}

export function OrderDetailView({ order }: OrderDetailViewProps) {
  const isBankTransfer = order.paymentMethod === 'BANK_TRANSFER';
  const isPaid = order.paymentStatus === 'PAID';

  return (
    <div className="space-y-8">
      {/* Success banner */}
      <div className="flex flex-col items-center justify-center rounded-[var(--radius-surface-large)] border border-emerald-200 bg-emerald-50/70 p-6 text-center shadow-sm sm:p-8">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 text-2xl text-white shadow-sm">
          ✓
        </div>
        <h2 className="mt-4 font-editorial text-2xl font-bold text-emerald-950 sm:text-3xl">
          Đặt hàng thành công!
        </h2>
        <p className="mt-2 text-sm text-emerald-800">
          Cảm ơn bạn đã mua sắm tại HomeStore. Mã đơn hàng của bạn là{' '}
          <strong className="font-mono text-base font-bold text-emerald-950">{order.orderNumber}</strong>.
        </p>
      </div>

      {/* 2-Column layout */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Delivery details & Payment instruction */}
        <div className="space-y-6 lg:col-span-7">
          {/* Order Details Card */}
          <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider text-[var(--color-muted)]">Mã đơn hàng</span>
                <div className="font-mono text-lg font-bold text-[var(--color-brand-hover)]">{order.orderNumber}</div>
              </div>
              <div className="flex items-center gap-2">
                {getOrderStatusBadge(order.orderStatus)}
                {getPaymentStatusBadge(order.paymentStatus)}
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
              <div>
                <span className="text-xs uppercase tracking-wider text-[var(--color-muted)]">Người nhận</span>
                <div className="font-semibold text-[var(--color-primary)]">{order.customerName}</div>
                <div className="text-xs text-[var(--color-muted)]">{order.customerPhone}</div>
                <div className="text-xs text-[var(--color-muted)]">{order.customerEmail}</div>
              </div>

              <div>
                <span className="text-xs uppercase tracking-wider text-[var(--color-muted)]">Địa chỉ giao hàng</span>
                <div className="text-[var(--color-primary)]">
                  {order.shippingAddressLine1}
                  {order.shippingWard ? `, ${order.shippingWard}` : ''}
                  {`, ${order.shippingDistrict}, ${order.shippingProvince}`}
                </div>
              </div>

              {order.orderNotes && (
                <div className="sm:col-span-2 rounded-[var(--radius-surface)] bg-[var(--color-canvas)] p-3 text-xs text-[var(--color-muted)]">
                  <strong>Ghi chú:</strong> {order.orderNotes}
                </div>
              )}
            </div>
          </div>

          {/* Bank Transfer Instructions Card */}
          {isBankTransfer && !isPaid && (
            <div className="rounded-[var(--radius-surface-large)] border border-blue-200 bg-blue-50/60 p-6 shadow-sm">
              <h3 className="font-editorial text-lg font-bold text-blue-950">
                🏦 Hướng dẫn chuyển khoản ngân hàng
              </h3>
              <p className="mt-1 text-xs text-blue-800">
                Vui lòng chuyển khoản theo thông tin dưới đây để đơn hàng được xác nhận nhanh nhất:
              </p>

              <div className="mt-4 space-y-2 rounded-[var(--radius-surface)] border border-blue-200 bg-white p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Ngân hàng:</span>
                  <span className="font-semibold text-[var(--color-primary)]">MB Bank (TMCP Quân Đội)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Số tài khoản:</span>
                  <span className="font-mono font-bold text-[var(--color-brand-hover)] text-base">0987654321</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Chủ tài khoản:</span>
                  <span className="font-semibold text-[var(--color-primary)]">HOMESTORE VIET NAM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Số tiền:</span>
                  <span className="font-bold text-[var(--color-brand-hover)]">{formatVND(order.totalAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-dashed border-gray-200 pt-2">
                  <span className="text-xs font-bold text-rose-600">Nội dung CK:</span>
                  <span className="font-mono font-bold text-rose-600 text-base">{order.orderNumber}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Ordered Items List & Summary */}
        <div className="lg:col-span-5">
          <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)]">
            <h3 className="font-editorial text-xl font-semibold text-[var(--color-brand-hover)]">
              Sản phẩm đã đặt ({order.items?.length || 0})
            </h3>

            <div className="mt-4 divide-y divide-[var(--color-border)]">
              {order.items?.map((item) => (
                <div key={item.id} className="flex items-center gap-3 py-3">
                  <div className="relative aspect-square h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-[var(--color-surface-subtle)]">
                    {item.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.thumbnailUrl} alt={item.productName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] text-[var(--color-muted)]">No img</div>
                    )}
                    <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-bl bg-[var(--color-brand-hover)] px-1 text-[10px] font-bold text-white">
                      x{item.quantity}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-1 text-xs font-semibold text-[var(--color-primary)]">
                      {item.productName}
                    </div>
                    <div className="text-[11px] text-[var(--color-muted)]">
                      {item.variantTitle}
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-[var(--color-brand-hover)]">
                      {formatVND(item.lineTotal)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="mt-5 space-y-2.5 divide-y divide-[var(--color-border)] text-sm">
              <div className="flex justify-between pt-1 text-[var(--color-muted)]">
                <span>Tạm tính</span>
                <span className="font-semibold text-[var(--color-primary)]">{formatVND(order.subtotal)}</span>
              </div>
              <div className="flex justify-between pt-2.5 text-[var(--color-muted)]">
                <span>Phí vận chuyển</span>
                <span className="font-semibold text-emerald-600">
                  {order.shippingFee === 0 ? 'Miễn phí' : formatVND(order.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between pt-2.5 text-base font-bold text-[var(--color-primary)]">
                <span>Tổng cộng</span>
                <span className="text-xl text-[var(--color-brand-hover)]">{formatVND(order.totalAmount)}</span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                href="/products"
                className="flex h-11 w-full items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-5 font-semibold text-white transition-colors hover:bg-[var(--color-brand-hover)]"
              >
                Tiếp tục mua sắm
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
