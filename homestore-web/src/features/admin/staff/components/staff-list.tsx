'use client';

import React from 'react';
import Link from 'next/link';
import { useAdminUser } from '@/components/admin/admin-user';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { focusRing } from '@/features/admin/goods/components/styles';
import { fetchStaff } from '../data/staff-api';
import { accessText } from '../model/staff-parts';

export function StaffList() {
  const { id: ownId } = useAdminUser();
  return (
    <LoadGate load={fetchStaff}>
      {(accounts) => (
        <ul className="mt-4 max-w-3xl">
          {accounts.map((account) => (
            <li
              key={account.id}
              className="border-b-2 border-[var(--color-brand-soft)]"
            >
              <Link
                href={`/admin/staff/${account.id}`}
                className={`block rounded-[var(--radius-control)] py-3.5 ${focusRing}`}
              >
                <span className="block break-words text-lg font-bold leading-snug">
                  {account.fullName}
                  {account.id === ownId && (
                    <span className="font-medium text-[var(--color-muted)]">
                      {' '}
                      (bạn)
                    </span>
                  )}
                </span>
                <span className="block break-all">{account.email}</span>
                <span className="block">
                  {accessText(account.owner, account.parts)}
                </span>
                {!account.active ? (
                  <span className="block font-medium text-[var(--color-price)]">
                    Đang khóa, không đăng nhập được
                  </span>
                ) : (
                  account.waitingForFirstLogin && (
                    <span className="block font-medium text-[var(--color-brand)]">
                      Chưa đổi mật khẩu tạm
                    </span>
                  )
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </LoadGate>
  );
}
