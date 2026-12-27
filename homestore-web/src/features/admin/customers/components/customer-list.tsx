'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useAdminUser } from '@/components/admin/admin-user';
import {
  choiceChip,
  errorBox,
  inputBox,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import { ConfirmDialog } from '@/features/admin/orders/components/confirm-dialog';
import {
  callHref,
  formatOrderTime,
  formatPhone,
} from '@/features/admin/orders/model/order-words';
import { PagedList } from '@/features/admin/paged-list';
import { usePagedList } from '@/features/admin/use-paged-list';
import { useSaving } from '@/features/admin/use-saving';
import { mayOpen } from '@/lib/config/admin-navigation';
import { formatVND } from '@/lib/format-currency';
import {
  type Buyer,
  type CustomerAccount,
  fetchBuyers,
  fetchCustomerAccounts,
  updateAdminCustomerStatus,
} from '../data/admin-customer-api';

const VIEWS = [
  {
    key: 'buyers',
    label: 'Người đã mua',
    placeholder: 'Tên hoặc số điện thoại',
  },
  {
    key: 'accounts',
    label: 'Tài khoản trên web',
    placeholder: 'Tên hoặc email',
  },
] as const;

const row =
  'flex items-center gap-4 border-b-2 border-[var(--color-brand-soft)] py-4';

export function CustomerList() {
  const [viewKey, setViewKey] =
    useState<(typeof VIEWS)[number]['key']>('buyers');
  const [words, setWords] = useState('');
  const typing = useRef<number | undefined>(undefined);
  const view = VIEWS.find(({ key }) => key === viewKey) ?? VIEWS[0];

  useEffect(() => () => window.clearTimeout(typing.current), []);

  return (
    <div className="mt-5 max-w-3xl">
      <div
        role="group"
        aria-label="Xem theo"
        className="flex flex-wrap gap-2.5"
      >
        {VIEWS.map(({ key, label }) => (
          <label key={key} className={choiceChip}>
            <input
              type="radio"
              name="xem-khach"
              className="sr-only"
              checked={viewKey === key}
              onChange={() => {
                window.clearTimeout(typing.current);
                setWords('');
                setViewKey(key);
              }}
            />
            {label}
          </label>
        ))}
      </div>
      <input
        key={viewKey}
        type="search"
        aria-label={`Tìm trong ${view.label.toLowerCase()}`}
        placeholder={view.placeholder}
        maxLength={100}
        onChange={(event) => {
          const next = event.target.value.trim();
          window.clearTimeout(typing.current);
          typing.current = window.setTimeout(() => setWords(next), 350);
        }}
        className={`${inputBox} mt-3`}
      />
      {viewKey === 'buyers' ? (
        <Buyers words={words} />
      ) : (
        <Accounts words={words} />
      )}
    </div>
  );
}

const phoneOf = ({ phone }: Buyer) => phone;

function Buyers({ words }: { words: string }) {
  const maySeeOrders = mayOpen(useAdminUser(), { part: 'ORDERS' });
  const load = useCallback((page: number) => fetchBuyers(words, page), [words]);
  const paged = usePagedList(load, phoneOf);

  return (
    <PagedList
      paged={paged}
      empty={words ? 'Không có ai như vậy.' : 'Chưa có ai đặt hàng.'}
      unit="người"
    >
      {(buyer) => (
        <li key={buyer.phone} className={row}>
          <div className="min-w-0 flex-1">
            <p className="break-words text-lg font-bold leading-snug">
              {buyer.name}
            </p>
            <p>
              <a
                href={callHref(buyer.phone)}
                className="inline-flex min-h-11 items-center font-medium text-[var(--color-brand)] underline"
              >
                {formatPhone(buyer.phone)}
              </a>
            </p>
            <p>{[buyer.ward, buyer.province].filter(Boolean).join(', ')}</p>
            <p>{boughtText(buyer)}</p>
            <p className="text-[15px] text-[var(--color-muted)]">
              Đặt gần nhất {formatOrderTime(buyer.lastOrderAt)}
            </p>
            {buyer.accountEmail && (
              <p className="break-all text-[15px] text-[var(--color-muted)]">
                Tài khoản {buyer.accountEmail}
              </p>
            )}
          </div>
          {maySeeOrders && (
            <Link
              href={`/admin/orders?${new URLSearchParams({ tab: 'all', q: buyer.phone })}`}
              className={`${outlineButton} shrink-0`}
            >
              Xem đơn
              <span className="sr-only"> của {buyer.name}</span>
            </Link>
          )}
        </li>
      )}
    </PagedList>
  );
}

function boughtText({ orders, cancelled, spent }: Buyer): string {
  if (cancelled === orders)
    return orders === 1 ? 'Đặt 1 đơn, đã hủy' : `Đặt ${orders} đơn, đều đã hủy`;
  const bought = `${orders - cancelled} đơn, ${formatVND(spent)}`;
  return cancelled > 0 ? `${bought}, thêm ${cancelled} đơn đã hủy` : bought;
}

const idOf = ({ id }: CustomerAccount) => id;

function Accounts({ words }: { words: string }) {
  const { run, message, isBusy } = useSaving();
  const [asked, setAsked] = useState<CustomerAccount | null>(null);
  const load = useCallback(
    (page: number) => fetchCustomerAccounts(words, page),
    [words]
  );
  const paged = usePagedList(load, idOf);

  return (
    <>
      <p role="alert" className={`${errorBox} mt-3 empty:hidden`}>
        {message}
      </p>
      <PagedList
        paged={paged}
        empty={
          words
            ? 'Không có tài khoản nào như vậy.'
            : 'Chưa có khách nào tạo tài khoản. Khách đặt hàng không cần tài khoản.'
        }
        unit="tài khoản"
      >
        {(account) => (
          <li key={account.id} className={row}>
            <div className="min-w-0 flex-1">
              <p className="break-words text-lg font-bold leading-snug">
                {account.fullName}
              </p>
              <p className="break-all">{account.email}</p>
              <p>
                {account.totalOrders > 0
                  ? `${account.totalOrders} đơn, đã mua ${formatVND(account.totalSpent)}`
                  : 'Chưa đặt đơn nào'}
              </p>
              <p className="text-[15px] text-[var(--color-muted)]">
                {/* Máy chủ ghi ngày tạo tài khoản theo giờ UTC, không kèm múi giờ. */}
                Tham gia{' '}
                {new Date(`${account.createdAt}Z`).toLocaleDateString('vi-VN')}
              </p>
              {!account.active && (
                <p className="font-medium text-[var(--color-price)]">
                  Đang khóa, không đăng nhập được
                </p>
              )}
            </div>
            <button
              type="button"
              aria-disabled={isBusy}
              onClick={() => !isBusy && setAsked(account)}
              className={`${outlineButton} shrink-0`}
            >
              {account.active ? 'Khóa' : 'Mở khóa'}
              <span className="sr-only"> tài khoản {account.fullName}</span>
            </button>
          </li>
        )}
      </PagedList>

      {asked && (
        <ConfirmDialog
          title={`${asked.active ? 'Khóa' : 'Mở khóa'} ${asked.fullName}?`}
          confirmLabel={asked.active ? 'Khóa tài khoản' : 'Mở khóa'}
          onConfirm={() =>
            run(
              () => updateAdminCustomerStatus(asked.id, !asked.active),
              () => paged.replace({ ...asked, active: !asked.active }),
              { leaves: false }
            )
          }
          onClose={() => setAsked(null)}
        >
          <p>
            {asked.active
              ? 'Người này bị thoát ra ngay và không đăng nhập lại được. Đơn đã đặt vẫn còn, và vẫn đặt hàng được khi không đăng nhập.'
              : 'Người này đăng nhập lại được như trước.'}
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
