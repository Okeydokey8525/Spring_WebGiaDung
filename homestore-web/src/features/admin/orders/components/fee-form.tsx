'use client';

import React, { useState } from 'react';
import { PriceField } from '@/features/admin/goods/components/fields';
import {
  mainButton,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import type { Order } from '@/features/order/model/order';
import { formatVND } from '@/lib/format-currency';
import { formatWeight } from '@/lib/format-weight';
import type { PackageWeight } from '../data/order-board-api';

function weightHint({ grams, notWeighed }: PackageWeight): string {
  const known = grams > 0 ? `Hàng nặng ${formatWeight(grams)}` : '';
  if (notWeighed.length === 0) return known && `${known}.`;
  const missing = `chưa cân ${notWeighed.join(', ')}`;
  return known
    ? `${known}, ${missing}.`
    : `${missing[0].toUpperCase()}${missing.slice(1)}.`;
}

export function FeeForm({
  order,
  weight,
  submitLabel,
  isBusy,
  onSubmit,
}: {
  order: Order;
  weight: PackageWeight;
  submitLabel: string;
  isBusy: boolean;
  onSubmit: (fee: number) => void;
}) {
  const [fee, setFee] = useState(
    order.shippingFeeConfirmed ? String(order.shippingFee) : ''
  );
  const [isMissing, setIsMissing] = useState(false);

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (fee === '') {
          setIsMissing(true);
          document.getElementById('phi-ship')?.focus();
          return;
        }
        if (!isBusy) onSubmit(Number(fee));
      }}
    >
      <div className="grid grid-cols-[1fr_auto] items-start gap-2.5">
        <PriceField
          id="phi-ship"
          label="Phí ship"
          value={fee}
          error={
            isMissing && fee === ''
              ? 'Nhập phí ship. Không lấy tiền ship thì bấm Miễn phí.'
              : undefined
          }
          hint={weightHint(weight)}
          onChange={setFee}
        />
        <button
          type="button"
          onClick={() => setFee('0')}
          // Ngang hàng với ô nhập, bên dưới dòng nhãn.
          className={`${outlineButton} mt-[30px] bg-white`}
        >
          Miễn phí
        </button>
      </div>
      <p className="text-lg" aria-live="polite">
        {fee === '' ? (
          <>Tiền hàng {formatVND(order.subtotal - order.discountAmount)}</>
        ) : (
          <>
            Khách trả tất cả{' '}
            <strong className="text-[var(--color-price)]">
              {formatVND(order.subtotal - order.discountAmount + Number(fee))}
            </strong>
          </>
        )}
      </p>
      <button type="submit" aria-disabled={isBusy} className={mainButton}>
        {submitLabel}
      </button>
    </form>
  );
}
