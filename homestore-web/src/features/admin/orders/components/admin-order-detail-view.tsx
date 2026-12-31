'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type {
  Order,
  OrderStatus,
  PaymentStatus,
} from '@/features/order/model/order';
import {
  formatShippingAddress,
  formatShippingFee,
} from '@/features/order/model/order-format';
import {
  updateAdminOrderStatus,
  updateAdminShippingFee,
} from '../data/admin-order-api';
import { formatVND } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';

interface AdminOrderDetailViewProps {
  initialOrder: Order;
}

function getOrderStatusBadge(status: OrderStatus) {
  switch (status) {
    case 'PENDING':
      return (
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
          Chờ xử lý
        </span>
      );
    case 'CONFIRMED':
      return (
        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
          Đã xác nhận
        </span>
      );
    case 'PROCESSING':
      return (
        <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-purple-800">
          Đang đóng gói
        </span>
      );
    case 'SHIPPED':
      return (
        <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">
          Đang giao hàng
        </span>
      );
    case 'DELIVERED':
      return (
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
          Đã giao thành công
        </span>
      );
    case 'CANCELLED':
      return (
        <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
          Đã hủy
        </span>
      );
  }
}

function getPaymentStatusBadge(status: PaymentStatus) {
  switch (status) {
    case 'PENDING':
      return (
        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
          Chưa thanh toán
        </span>
      );
    case 'PAID':
      return (
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
          Đã thanh toán
        </span>
      );
    case 'FAILED':
      return (
        <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 border border-rose-200">
          Thất bại
        </span>
      );
    case 'REFUNDED':
      return (
        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700 border border-gray-300">
          Đã hoàn tiền
        </span>
      );
  }
}

export function AdminOrderDetailView({
  initialOrder,
}: AdminOrderDetailViewProps) {
  const [order, setOrder] = useState<Order>(initialOrder);
  const [isUpdating, setIsUpdating] = useState(false);
  const [feeInput, setFeeInput] = useState(
    initialOrder.shippingFeeConfirmed ? String(initialOrder.shippingFee) : ''
  );
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const canEditFee =
    ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.orderStatus) &&
    order.paymentStatus === 'PENDING';

  const handleSaveFee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsUpdating(true);
      setFeedback(null);
      setOrder(await updateAdminShippingFee(order.id, Number(feeInput)));
      setFeedback({
        type: 'success',
        message: 'Đã lưu phí ship và tính lại tổng tiền.',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Không thể lưu phí ship.',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleStatusChange = async (
    newStatus: OrderStatus,
    newPaymentStatus?: PaymentStatus
  ) => {
    if (newStatus === 'SHIPPED' && !order.shippingFeeConfirmed) {
      setFeedback({
        type: 'error',
        message:
          'Nhập phí ship trước (0 nếu miễn phí), vì sau bước này sẽ không sửa được nữa.',
      });
      return;
    }

    if (newStatus === 'CANCELLED') {
      if (
        !confirm(
          'Bạn có chắc chắn muốn HỦY đơn hàng này? Toàn bộ số lượng sản phẩm trong đơn sẽ tự động được hoàn trả vào tồn kho kho hàng.'
        )
      ) {
        return;
      }
    }

    try {
      setIsUpdating(true);
      setFeedback(null);
      const updated = await updateAdminOrderStatus(order.id, {
        orderStatus: newStatus,
        paymentStatus: newPaymentStatus ?? order.paymentStatus,
      });
      setOrder(updated);
      setFeedback({
        type: 'success',
        message: 'Cập nhật trạng thái đơn hàng thành công!',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Không thể cập nhật đơn hàng.',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleMarkAsPaid = async () => {
    if (canEditFee && !order.shippingFeeConfirmed) {
      setFeedback({
        type: 'error',
        message:
          'Nhập phí ship trước (0 nếu miễn phí), vì sau bước này sẽ không sửa được nữa.',
      });
      return;
    }

    try {
      setIsUpdating(true);
      setFeedback(null);
      const updated = await updateAdminOrderStatus(order.id, {
        orderStatus: order.orderStatus,
        paymentStatus: 'PAID',
      });
      setOrder(updated);
      setFeedback({
        type: 'success',
        message: 'Đã đánh dấu đơn hàng là Đã thanh toán!',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Không thể cập nhật trạng thái thanh toán.',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back button & Title */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
          >
            ← Quay lại danh sách đơn hàng
          </Link>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Đơn hàng{' '}
              <span className="font-mono text-blue-600">
                {order.orderNumber}
              </span>
            </h1>
            {getOrderStatusBadge(order.orderStatus)}
            {getPaymentStatusBadge(order.paymentStatus)}
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Ngày tạo:{' '}
          <strong className="text-slate-800">
            {new Date(order.createdAt).toLocaleDateString('vi-VN', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </strong>
        </div>
      </div>

      {/* Feedback banner */}
      {feedback && (
        <div
          className={`rounded-xl border p-4 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Action Toolbar Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Hành động xử lý đơn hàng
        </h2>

        <div className="mt-3 flex flex-wrap gap-2.5">
          {order.orderStatus === 'PENDING' && (
            <>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => handleStatusChange('CONFIRMED')}
                className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
              >
                ✓ Xác nhận đơn hàng
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => handleStatusChange('CANCELLED')}
                className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                ✕ Hủy đơn hàng (Hoàn kho)
              </button>
            </>
          )}

          {order.orderStatus === 'CONFIRMED' && (
            <>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => handleStatusChange('PROCESSING')}
                className="inline-flex items-center rounded-lg bg-purple-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-purple-700 disabled:opacity-50"
              >
                📦 Chuyển sang đóng gói
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => handleStatusChange('CANCELLED')}
                className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                ✕ Hủy đơn hàng (Hoàn kho)
              </button>
            </>
          )}

          {order.orderStatus === 'PROCESSING' && (
            <>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => handleStatusChange('SHIPPED')}
                className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
              >
                🚚 Bắt đầu giao hàng
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => handleStatusChange('CANCELLED')}
                className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                ✕ Hủy đơn hàng (Hoàn kho)
              </button>
            </>
          )}

          {order.orderStatus === 'SHIPPED' && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleStatusChange('DELIVERED', 'PAID')}
              className="inline-flex items-center rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              ✓ Đã giao thành công (Hoàn tất)
            </button>
          )}

          {order.paymentStatus !== 'PAID' &&
            order.orderStatus !== 'CANCELLED' && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={handleMarkAsPaid}
                className="inline-flex items-center rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
              >
                💰 Đánh dấu đã thanh toán
              </button>
            )}
        </div>

        {canEditFee && (
          <form
            onSubmit={handleSaveFee}
            className="mt-4 flex flex-wrap items-end gap-2.5 border-t border-slate-100 pt-4"
          >
            <label className="text-xs font-semibold text-slate-700">
              Phí ship (đồng), nhập 0 nếu miễn phí
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                required
                value={feeInput}
                onChange={(e) => setFeeInput(e.target.value)}
                className="mt-1 block h-10 w-56 rounded-lg border border-slate-300 px-3 text-sm font-bold text-slate-900 outline-none focus:border-slate-900"
              />
            </label>
            <button
              type="submit"
              disabled={isUpdating}
              className="h-10 rounded-lg bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Lưu phí ship
            </button>
            {!order.shippingFeeConfirmed && (
              <span className="pb-2.5 text-xs font-semibold text-amber-700">
                Chưa báo phí ship cho khách
              </span>
            )}
          </form>
        )}
      </div>

      {/* 2-Column layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Customer & Delivery Info */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm text-xs space-y-4">
            <div>
              <span className="font-bold uppercase tracking-wider text-slate-400">
                Khách hàng
              </span>
              <div className="mt-1 text-sm font-semibold text-slate-800">
                {order.customerName}
              </div>
              <div className="text-slate-600">{order.customerPhone}</div>
              {order.customerEmail && (
                <div className="text-slate-600">{order.customerEmail}</div>
              )}
            </div>

            <div className="border-t border-slate-100 pt-3">
              <span className="font-bold uppercase tracking-wider text-slate-400">
                Địa chỉ nhận hàng
              </span>
              <div className="mt-1 text-slate-800">
                {formatShippingAddress(order)}
                {order.deliveryPoint && (
                  <a
                    className="mt-1 block font-semibold underline"
                    href={`https://www.google.com/maps/search/?api=1&query=${order.deliveryPoint.latitude}%2C${order.deliveryPoint.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Xem ghim giao hàng
                  </a>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <span className="font-bold uppercase tracking-wider text-slate-400">
                Phương thức thanh toán
              </span>
              <div className="mt-1 font-semibold text-slate-800">
                {order.paymentMethod === 'COD'
                  ? 'Thanh toán khi nhận hàng (COD)'
                  : 'Chuyển khoản ngân hàng'}
              </div>
            </div>

            {order.orderNotes && (
              <div className="border-t border-slate-100 pt-3">
                <span className="font-bold uppercase tracking-wider text-slate-400">
                  Ghi chú
                </span>
                <div className="mt-1 text-slate-700 italic">
                  {order.orderNotes}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Ordered Items List & Summary */}
        <div className="space-y-6 lg:col-span-8">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5 text-xs font-bold text-slate-700">
              Sản phẩm trong đơn ({order.items?.length || 0})
            </div>

            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Sản phẩm</th>
                  <th className="px-5 py-3 text-right">Đơn giá</th>
                  <th className="px-5 py-3 text-center">Số lượng</th>
                  <th className="px-5 py-3 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.items?.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="aspect-square h-12 w-12 shrink-0 overflow-hidden rounded border border-slate-200 bg-slate-50">
                          {item.thumbnailUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={pictureAt(item.thumbnailUrl, 200)}
                              alt={item.productName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-400">
                              No img
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-800">
                            {item.productName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {item.variantTitle} •{' '}
                            <span className="font-mono">{item.sku}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right font-medium text-slate-700">
                      {formatVND(item.unitPrice)}
                    </td>
                    <td className="px-5 py-3.5 text-center font-bold text-slate-900">
                      {item.quantity}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-slate-900">
                      {formatVND(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className="border-t border-slate-200 bg-slate-50/50 p-5 text-xs">
              <div className="ml-auto max-w-xs space-y-2">
                <div className="flex justify-between text-slate-500">
                  <span>Tạm tính</span>
                  <span className="font-semibold text-slate-800">
                    {formatVND(order.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Phí vận chuyển</span>
                  <span className="font-semibold text-slate-800">
                    {order.shippingFeeConfirmed
                      ? formatShippingFee(order)
                      : 'Chưa báo'}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                  <span>Tổng tiền</span>
                  <span className="text-base text-blue-600">
                    {formatVND(order.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
