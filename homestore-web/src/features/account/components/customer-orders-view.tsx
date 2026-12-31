'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import type { Order, OrderStatus, PaymentStatus } from '@/features/order/model/order';
import { fetchMyOrders } from '@/features/order/data/order-api';
import { isAwaitingCod } from '@/features/order/model/order-format';
import { formatVND } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';

function getOrderStatusBadge(status: OrderStatus) {
  switch (status) {
    case 'PENDING':
      return <span className="rounded-[var(--radius-pill)] bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-800">Đang chờ xử lý</span>;
    case 'CONFIRMED':
      return <span className="rounded-[var(--radius-pill)] bg-blue-100 px-3 py-0.5 text-xs font-bold text-blue-800">Đã xác nhận</span>;
    case 'PROCESSING':
      return <span className="rounded-[var(--radius-pill)] bg-purple-100 px-3 py-0.5 text-xs font-bold text-purple-800">Đang đóng gói</span>;
    case 'SHIPPED':
      return <span className="rounded-[var(--radius-pill)] bg-indigo-100 px-3 py-0.5 text-xs font-bold text-indigo-800">Đang vận chuyển</span>;
    case 'DELIVERED':
      return <span className="rounded-[var(--radius-pill)] bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800">Đã giao thành công</span>;
    case 'CANCELLED':
      return <span className="rounded-[var(--radius-pill)] bg-rose-100 px-3 py-0.5 text-xs font-bold text-rose-800">Đã hủy</span>;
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

export function CustomerOrdersView() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const loadOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await fetchMyOrders({ page, size: 10 });
      setOrders(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  if (isLoading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-[var(--color-brand)] border-r-transparent" />
          <p className="mt-3 text-xs text-[var(--color-muted)]">Đang tải lịch sử đơn hàng...</p>
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="mt-6 rounded-[var(--radius-surface)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
        <h3 className="text-lg font-semibold text-[var(--color-primary)]">
          Bạn chưa có đơn hàng nào
        </h3>
        <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-[var(--color-muted)]">
          Đặt hàng xong, đơn sẽ hiện ở đây để bạn xem đang giao tới đâu.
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
      <div className="text-xs text-[var(--color-muted)]">
        Tổng số: <strong className="text-[var(--color-primary)]">{totalElements}</strong> đơn hàng đã đặt
      </div>

      <div className="space-y-5">
        {orders.map((order) => (
          <div
            key={order.id}
            className="overflow-hidden rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-subtle)] transition-all hover:border-[var(--color-brand)]"
          >
            {/* Card Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-5 py-3.5">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[var(--color-muted)]">Mã đơn hàng</span>
                <div className="font-mono text-sm font-bold text-[var(--color-brand-hover)]">
                  {order.orderNumber}
                </div>
              </div>

              <div className="text-xs text-[var(--color-muted)]">
                Ngày đặt:{' '}
                <strong className="text-[var(--color-primary)]">
                  {new Date(order.createdAt).toLocaleDateString('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })}
                </strong>
              </div>

              <div className="flex items-center gap-2">
                {getOrderStatusBadge(order.orderStatus)}
                {(order.orderStatus !== 'DELIVERED' || !isAwaitingCod(order)) && getPaymentStatusBadge(order.paymentStatus)}
              </div>
            </div>

            {/* Items Preview */}
            <div className="divide-y divide-[var(--color-border)] px-5">
              {order.items?.map((item) => (
                <div key={item.id} className="flex items-center gap-4 py-3.5">
                  <div className="relative aspect-square h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-[var(--color-canvas)]">
                    {item.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={pictureAt(item.thumbnailUrl, 200)} alt={item.productName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] text-[var(--color-muted)]">No img</div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-xs text-[var(--color-primary)]">
                      {item.productName}
                    </div>
                    <div className="text-[11px] text-[var(--color-muted)]">
                      {item.variantTitle} • SKU: {item.sku}
                    </div>
                  </div>

                  <div className="text-right text-xs">
                    <div className="font-bold text-[var(--color-primary)]">{formatVND(item.unitPrice)}</div>
                    <div className="text-[11px] text-[var(--color-muted)]">Số lượng: x{item.quantity}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Card Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-5 py-3.5">
              <div className="text-xs text-[var(--color-muted)]">
                Tổng thanh toán:{' '}
                <span className="text-sm font-bold text-[var(--color-brand-hover)]">
                  {formatVND(order.totalAmount)}
                </span>
              </div>

              <Link
                href={`/orders/${order.orderNumber}`}
                className="inline-flex min-h-8 items-center rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] px-3.5 text-xs font-semibold text-[var(--color-brand-hover)] hover:bg-[var(--color-brand-hover)] hover:text-white transition-colors"
              >
                Xem chi tiết đơn hàng →
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs">
          <span className="text-[var(--color-muted)]">Trang {page + 1} / {totalPages}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 0}
              onClick={() => setPage(page - 1)}
              className="rounded border border-[var(--color-border)] px-3 py-1 font-semibold text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] disabled:opacity-40"
            >
              Trước
            </button>
            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => setPage(page + 1)}
              className="rounded border border-[var(--color-border)] px-3 py-1 font-semibold text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
