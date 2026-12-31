'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import {
  choiceChip,
  focusRing,
} from '@/features/admin/goods/components/styles';
import { formatOrderTime } from '@/features/admin/orders/model/order-words';
import { PagedList } from '@/features/admin/paged-list';
import { usePagedList } from '@/features/admin/use-paged-list';
import { formatVND } from '@/lib/format-currency';
import {
  type ChangeKind,
  fetchChanges,
  type ShopChange,
} from '../data/changes-api';

const KINDS: { kind?: ChangeKind; label: string }[] = [
  { label: 'Tất cả' },
  { kind: 'PRICE', label: 'Sửa giá' },
  { kind: 'STOCK', label: 'Sửa số lượng' },
  { kind: 'ORDER_CANCELLED', label: 'Hủy đơn' },
  { kind: 'PROMOTION', label: 'Giảm giá' },
  { kind: 'PAYMENT_SETTINGS', label: 'Nhận tiền' },
];

const idOf = ({ id }: ShopChange) => id;

export function ChangeList() {
  const [kind, setKind] = useState<ChangeKind>();
  const load = useCallback((page: number) => fetchChanges(kind, page), [kind]);
  const paged = usePagedList(load, idOf);

  return (
    <div className="mt-4 max-w-3xl">
      <div
        role="group"
        aria-label="Loại thay đổi"
        className="flex flex-wrap gap-2.5"
      >
        {KINDS.map(({ kind: value, label }) => (
          <label key={label} className={choiceChip}>
            <input
              type="radio"
              name="loai-thay-doi"
              className="sr-only"
              checked={kind === value}
              onChange={() => setKind(value)}
            />
            {label}
          </label>
        ))}
      </div>
      <PagedList paged={paged} empty="Chưa có gì." unit="lần thay đổi">
        {(change) => (
          <li
            key={change.id}
            className="border-b-2 border-[var(--color-brand-soft)] py-3.5"
          >
            <p className="break-words text-[17px] font-bold leading-snug">
              <Subject change={change} />
            </p>
            <Values change={change} />
            <p className="text-[15px] text-[var(--color-muted)]">
              {change.actorName}, {formatOrderTime(change.changedAt)}
            </p>
          </li>
        )}
      </PagedList>
    </div>
  );
}

const words: Record<ChangeKind, string> = {
  PRICE: 'Sửa giá ',
  STOCK: 'Sửa số lượng ',
  ORDER_CANCELLED: 'Hủy đơn ',
  PROMOTION: '',
  PAYMENT_SETTINGS: '',
};

const pages: Record<ChangeKind, string> = {
  PRICE: '/admin/products',
  STOCK: '/admin/products',
  ORDER_CANCELLED: '/admin/orders',
  PROMOTION: '/admin/promotions',
  PAYMENT_SETTINGS: '/admin/shop',
};

function Subject({
  change: { kind, subject, targetId },
}: {
  change: ShopChange;
}) {
  const text = `${words[kind]}${subject}`;
  if (targetId === null || subject.startsWith('Xóa ')) return text;
  return (
    <Link
      href={`${pages[kind]}/${targetId}`}
      className={`rounded-[var(--radius-control)] underline decoration-[var(--color-border-strong)] underline-offset-4 hover:decoration-current ${focusRing}`}
    >
      {text}
    </Link>
  );
}

function Values({
  change: { kind, oldValue, newValue },
}: {
  change: ShopChange;
}) {
  if (oldValue === null || newValue === null) return null;
  const show = (value: number) =>
    kind === 'PRICE' ? formatVND(value) : value.toLocaleString('vi-VN');
  return (
    <p>
      Từ {show(oldValue)} thành <strong>{show(newValue)}</strong>
    </p>
  );
}
