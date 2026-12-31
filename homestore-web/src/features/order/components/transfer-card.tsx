'use client';

import React, { useState } from 'react';
import { formatVND } from '@/lib/format-currency';
import { copyText } from '@/lib/utils/copy-text';
import { pictureToShare } from '@/lib/picture-size';
import type { TransferTarget } from '../model/order';

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2';
const outline = `inline-flex min-h-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] bg-white px-3.5 font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] ${focusRing}`;

/** Khách xem đơn trên chính điện thoại sẽ chuyển tiền, nên phải lưu được ảnh mã QR và chép được từng dòng. */
export function TransferCard({
  target,
  amount,
  orderNumber,
}: {
  target: TransferTarget;
  amount: number;
  orderNumber: string;
}) {
  const [copied, setCopied] = useState('');

  const lines = [
    { label: 'Số tiền', value: formatVND(amount), copy: String(amount) },
    { label: 'Nội dung', value: orderNumber, copy: orderNumber },
    ...(target.accountNumber
      ? [
          {
            label: 'Số tài khoản',
            value: target.accountNumber,
            copy: target.accountNumber,
          },
        ]
      : []),
    { label: 'Ngân hàng', value: target.bankName },
    { label: 'Chủ tài khoản', value: target.accountName },
  ].filter((line) => line.value) as {
    label: string;
    value: string;
    copy?: string;
  }[];

  return (
    <section className="rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] p-4 text-base sm:p-6">
      <h3 className="font-editorial text-[27px] font-extrabold leading-tight text-[var(--color-brand)]">
        Chuyển khoản cho shop
      </h3>
      <dl className="mt-3">
        {lines.map(({ label, value, copy }) => (
          <div
            key={label}
            className="flex min-h-14 items-center justify-between gap-3 border-b-2 border-white py-1.5"
          >
            <div className="min-w-0">
              <dt className="text-[15px] text-[var(--color-muted)]">{label}</dt>
              <dd className="break-words text-lg font-bold leading-snug">
                {value}
              </dd>
            </div>
            {copy && (
              <button
                type="button"
                aria-label={`Chép ${label.toLowerCase()}`}
                onClick={async () =>
                  setCopied((await copyText(copy)) ? label : '')
                }
                className={outline}
              >
                {copied === label ? 'Đã chép' : 'Chép'}
              </button>
            )}
          </div>
        ))}
      </dl>
      {target.qrImageUrl && (
        <div className="mt-4 grid justify-items-center gap-3">
          {/* Dùng bản JPEG cỡ lớn: mã QR cần đủ nét, và ứng dụng ngân hàng mở được ảnh đã lưu. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={pictureToShare(target.qrImageUrl)}
            alt="Mã QR nhận tiền của shop"
            className="max-h-[70vh] w-full max-w-xs rounded-[var(--radius-control)] bg-white object-contain"
          />
          <a
            href={pictureToShare(target.qrImageUrl)}
            download={target.qrImageUrl.endsWith('.png') ? 'ma-qr-tram-ank.png' : 'ma-qr-tram-ank.jpg'}
            className={outline}
          >
            Lưu ảnh mã QR
          </a>
          <p className="max-w-sm text-center">
            Quét mã bằng ứng dụng ngân hàng. Kiểm tra tên người nhận, số tiền và nội dung trước khi xác nhận.
          </p>
        </div>
      )}
    </section>
  );
}
