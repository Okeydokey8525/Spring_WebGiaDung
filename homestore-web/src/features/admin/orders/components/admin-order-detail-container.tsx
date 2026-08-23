'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import type { Order } from '@/features/order/model/order';
import { fetchAdminOrder } from '../data/admin-order-api';
import { AdminOrderDetailView } from './admin-order-detail-view';

interface AdminOrderDetailContainerProps {
  orderId: number;
}

export function AdminOrderDetailContainer({ orderId }: AdminOrderDetailContainerProps) {
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchAdminOrder(orderId);
      if (!data) {
        setError('Không tìm thấy thông tin đơn hàng');
      } else {
        setOrder(data);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi khi tải chi tiết đơn hàng');
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  if (isLoading) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-slate-900 border-r-transparent" />
          <p className="mt-3 text-xs text-slate-500">Đang tải thông tin đơn hàng...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="rounded-xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <h2 className="text-lg font-bold text-slate-800">Không tìm thấy đơn hàng</h2>
        <p className="mt-2 text-xs text-slate-500">{error || 'Đơn hàng không tồn tại hoặc đã bị xóa.'}</p>
        <Link
          href="/admin/orders"
          className="mt-5 inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          ← Quay lại danh sách đơn hàng
        </Link>
      </div>
    );
  }

  return <AdminOrderDetailView initialOrder={order} />;
}
