'use client';

import React, { useEffect, useState, useCallback } from 'react';
import type { Order } from '@/features/order/model/order';
import { fetchAdminOrders, updateAdminOrderStatus } from '@/features/admin/orders/data/admin-order-api';
import { formatVND } from '@/lib/format-currency';

interface PaymentConfig {
  codEnabled: boolean;
  codMaxLimit: number;
  bankEnabled: boolean;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  branch: string;
  transferSyntax: string;
  vnpayEnabled: boolean;
  vnpaySandbox: boolean;
}

const STORAGE_KEY = 'homestore_payment_configs';

const defaultPaymentConfig: PaymentConfig = {
  codEnabled: true,
  codMaxLimit: 15000000,
  bankEnabled: false,
  bankName: '',
  accountNumber: '',
  accountHolder: '',
  branch: '',
  transferSyntax: '[Mã đơn hàng]',
  vnpayEnabled: false,
  vnpaySandbox: true,
};

export function AdminPaymentsManager() {
  const [config, setConfig] = useState<PaymentConfig>(defaultPaymentConfig);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setConfig(JSON.parse(stored));
      } else {
        setConfig(defaultPaymentConfig);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultPaymentConfig));
      }
    } catch {
      setConfig(defaultPaymentConfig);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    try {
      setIsLoadingOrders(true);
      const data = await fetchAdminOrders();
      setOrders(data.content);
    } finally {
      setIsLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      setFeedback('Đã lưu cấu hình thanh toán thành công!');
      setTimeout(() => setFeedback(null), 2500);
    } catch {
      // Ignore
    }
  };

  const handleMarkAsPaid = async (order: Order) => {
    if (!order.shippingFeeConfirmed && ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.orderStatus)) {
      alert('Đơn này chưa có phí ship. Hãy mở đơn và nhập phí ship trước (0 nếu miễn phí).');
      return;
    }
    if (!confirm(`Xác nhận đã nhận tiền thanh toán cho đơn hàng ${order.orderNumber}?`)) return;
    try {
      await updateAdminOrderStatus(order.id, {
        orderStatus: order.orderStatus === 'PENDING' ? 'CONFIRMED' : order.orderStatus,
        paymentStatus: 'PAID',
      });
      await loadOrders();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Lỗi cập nhật');
    }
  };

  return (
    <div className="space-y-10">
      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}

      {/* Block 1: Payment Methods Configuration */}
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Cấu hình Phương thức Thanh toán
          </h3>
          <p className="text-xs text-slate-500">
            Kích hoạt và cài đặt thông tin các hình thức thanh toán được hỗ trợ trên website.
          </p>
        </div>

        <form onSubmit={handleSaveConfig} className="grid gap-5 md:grid-cols-3 text-xs">
          {/* Method 1: COD */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900">💵 Thanh toán khi nhận hàng (COD)</span>
                <input
                  type="checkbox"
                  checked={config.codEnabled}
                  onChange={(e) => setConfig({ ...config, codEnabled: e.target.checked })}
                  className="h-4 w-4 rounded text-slate-900"
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Khách hàng thanh toán tiền mặt trực tiếp cho nhân viên giao hàng khi nhận sản phẩm.
              </p>
              <div>
                <label className="block font-bold text-slate-700">Hạn mức tối đa (VND)</label>
                <input
                  type="number"
                  min={0}
                  step={1000000}
                  value={config.codMaxLimit}
                  onChange={(e) => setConfig({ ...config, codMaxLimit: Number(e.target.value) })}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 font-mono outline-none focus:border-slate-900"
                />
              </div>
            </div>
            <div className="pt-2 text-[10px] text-slate-400">
              Trạng thái: {config.codEnabled ? '🟢 Đang hoạt động' : '🔴 Đã tắt'}
            </div>
          </div>

          {/* Method 2: Bank Transfer */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900">🏦 Chuyển khoản Ngân hàng</span>
                <input
                  type="checkbox"
                  checked={config.bankEnabled}
                  onChange={(e) => setConfig({ ...config, bankEnabled: e.target.checked })}
                  className="h-4 w-4 rounded text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700">Ngân hàng</label>
                <input
                  type="text"
                  value={config.bankName}
                  onChange={(e) => setConfig({ ...config, bankName: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700">Số tài khoản</label>
                <input
                  type="text"
                  value={config.accountNumber}
                  onChange={(e) => setConfig({ ...config, accountNumber: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 font-mono outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700">Chủ tài khoản</label>
                <input
                  type="text"
                  value={config.accountHolder}
                  onChange={(e) => setConfig({ ...config, accountHolder: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-slate-900"
                />
              </div>
            </div>
            <div className="pt-2 text-[10px] text-slate-400">
              Trạng thái: {config.bankEnabled ? '🟢 Đang hoạt động' : '🔴 Đã tắt'}
            </div>
          </div>

          {/* Method 3: Online Gateway */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900">💳 Cổng VNPay / MoMo QR</span>
                <input
                  type="checkbox"
                  checked={config.vnpayEnabled}
                  onChange={(e) => setConfig({ ...config, vnpayEnabled: e.target.checked })}
                  className="h-4 w-4 rounded text-slate-900"
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Thanh toán qua quét mã QR hoặc thẻ ATM nội địa / thẻ quốc tế Visa, MasterCard.
              </p>
              <label className="flex items-center gap-2 pt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.vnpaySandbox}
                  onChange={(e) => setConfig({ ...config, vnpaySandbox: e.target.checked })}
                  className="h-4 w-4 rounded text-slate-900"
                />
                <span className="font-semibold text-slate-700">Chế độ Thử nghiệm (Sandbox Mode)</span>
              </label>
            </div>
            <div className="pt-2 text-[10px] text-slate-400">
              Trạng thái: {config.vnpayEnabled ? '🟢 Đang hoạt động' : '🔴 Đã tắt'}
            </div>
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-slate-900 px-6 text-xs font-bold text-white shadow-sm hover:bg-slate-800 transition-colors"
            >
              Lưu cấu hình thanh toán
            </button>
          </div>
        </form>
      </section>

      {/* Block 2: Live Payment Transactions Table */}
      <section className="space-y-4 border-t border-slate-200 pt-8">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Lịch sử & Giao dịch Thanh toán Đơn hàng ({orders.length})
          </h3>
          <p className="text-xs text-slate-500">
            Dữ liệu giao dịch được tổng hợp tự động từ danh sách đơn hàng đã đặt trên hệ thống.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Mã đơn hàng</th>
                  <th className="px-4 py-3.5">Khách hàng</th>
                  <th className="px-4 py-3.5">Phương thức</th>
                  <th className="px-4 py-3.5">Số tiền</th>
                  <th className="px-4 py-3.5">Trạng thái TT</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoadingOrders ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Đang tải danh sách giao dịch...
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Chưa có giao dịch thanh toán nào được ghi nhận.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-900">
                        {order.orderNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-800">{order.customerName}</div>
                        <div className="text-[11px] text-slate-500">{order.customerPhone}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 border border-slate-200">
                          {order.paymentMethod === 'COD' ? '💵 COD' : '🏦 Chuyển khoản'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-900">
                        {formatVND(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3.5">
                        {order.paymentStatus === 'PAID' ? (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                            Đã thanh toán
                          </span>
                        ) : order.paymentStatus === 'REFUNDED' ? (
                          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 border border-rose-200">
                            Đã hoàn tiền
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 border border-amber-200">
                            Chờ thanh toán
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {order.paymentStatus === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => handleMarkAsPaid(order)}
                            className="inline-flex items-center rounded bg-slate-900 px-3 py-1 text-[11px] font-bold text-white hover:bg-slate-800"
                          >
                            Xác nhận đã nhận tiền
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
