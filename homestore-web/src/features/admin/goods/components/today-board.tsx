'use client';

import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils/cn';
import { fetchOrderBoard } from '@/features/admin/orders/data/order-board-api';
import { fetchGoods } from '../data/goods-api';
import { LoadGate } from './load-gate';
import { focusRing } from './styles';

async function loadToday() {
  const [orders, goods] = await Promise.all([
    fetchOrderBoard('todo', '', 0, 1),
    fetchGoods('all', '', 0, 1),
  ]);
  return { orders: orders.counts, counts: goods.counts };
}

export function TodayBoard() {
  return (
    <LoadGate load={loadToday}>
      {({ orders, counts }) => (
        <ul className="max-w-2xl">
          <Task
            count={orders.call}
            href="/admin/orders"
            label="đơn mới, chờ gọi lại cho khách"
            urgent
          />
          <Task
            count={orders.send}
            href="/admin/orders"
            label="đơn chờ gói và gửi"
          />
          {orders.refund > 0 && (
            <Task
              count={orders.refund}
              href="/admin/orders"
              label="đơn phải trả lại tiền"
              urgent
            />
          )}
          <Task
            count={counts.out}
            href="/admin/products?tab=out"
            label="món đã hết hàng"
          />
          <Task
            count={counts.low}
            href="/admin/products?tab=low"
            label="món sắp hết"
          />
          <Task
            count={counts.selling}
            href="/admin/products?tab=selling"
            label="món đang bán trên web"
          />
        </ul>
      )}
    </LoadGate>
  );
}

function Task({
  count,
  href,
  label,
  urgent = false,
}: {
  count: number;
  href: string;
  label: string;
  urgent?: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        className={cn(
          'mb-2.5 grid min-h-[76px] grid-cols-[5.5rem_1fr] items-center gap-3 rounded-[var(--radius-surface)] px-3 py-2 text-lg font-medium leading-snug',
          urgent && count > 0
            ? 'bg-[var(--color-accent-warm)] hover:bg-[#ffd2d7]'
            : 'bg-[var(--color-surface-subtle)] hover:bg-[var(--color-brand-soft)]',
          focusRing
        )}
      >
        <span
          className={cn(
            'text-center font-editorial text-[42px] font-extrabold leading-none',
            urgent && count > 0
              ? 'text-[var(--color-price)]'
              : 'text-[var(--color-brand)]'
          )}
        >
          {count.toLocaleString('vi-VN')}
        </span>
        {label}
      </Link>
    </li>
  );
}
