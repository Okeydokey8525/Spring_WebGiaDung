'use client';

import React from 'react';
import { CameraIcon } from '@/components/layout/site-icons';
import type { Picture } from '@/features/admin/banners/model/banner-draft';
import { focusRing } from '@/features/admin/goods/components/styles';

/** Ảnh mã QR giữ nguyên khung, vì cắt mất một góc là không quét được nữa. */
export function QrSlot({
  picture,
  onPick,
  onRemove,
}: {
  picture: Picture | null;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  return (
    <div>
      <p id="shop-qr-ten" className="mb-1.5 font-bold">
        Ảnh mã QR nhận tiền
      </p>
      <label
        className={`relative grid min-h-48 w-full max-w-xs cursor-pointer place-items-center overflow-hidden rounded-[var(--radius-surface)] text-center font-bold text-[var(--color-brand)] has-focus-visible:ring-3 has-focus-visible:ring-[var(--color-focus-ring)] has-focus-visible:ring-offset-2 ${picture ? 'bg-[var(--color-brand-soft)] p-2 pb-16' : 'border-3 border-dashed border-[var(--color-brand)] bg-[var(--color-surface-subtle)] hover:bg-[var(--color-brand-soft)]'}`}
      >
        {picture && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={picture.src}
            alt="Mã QR đang dùng"
            className="max-h-96 max-w-full object-contain"
          />
        )}
        <span
          className={
            picture
              ? 'absolute bottom-2 right-2 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] bg-white px-3'
              : 'grid justify-items-center gap-1.5'
          }
        >
          <CameraIcon width={picture ? 22 : 40} height={picture ? 22 : 40} />
          {picture ? 'Đổi ảnh' : 'Chọn ảnh mã QR'}
        </span>
        <input
          id="shop-qr"
          type="file"
          accept="image/png,image/jpeg"
          aria-labelledby="shop-qr-ten"
          className="sr-only"
          onChange={({ currentTarget: input }) => {
            const file = input.files?.[0];
            if (file) onPick(file);
            input.value = '';
          }}
        />
      </label>
      {picture && (
        <button
          type="button"
          onClick={onRemove}
          className={`min-h-11 rounded-[var(--radius-control)] font-medium underline ${focusRing}`}
        >
          Bỏ ảnh
        </button>
      )}
      <p className="mt-1.5 text-[15px] text-[var(--color-muted)]">
        Tải ảnh VietQR nhận tiền theo số tài khoản, chưa điền số tiền. Dùng JPG hoặc PNG tối đa 2 MB.
        Sau khi lưu, quét thử trong ứng dụng ngân hàng để kiểm tra tên chủ tài khoản và ngân hàng.
      </p>
    </div>
  );
}
