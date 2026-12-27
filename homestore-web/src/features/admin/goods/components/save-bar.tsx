import React from 'react';
import { mainButton } from './styles';

/** Nút lưu luôn nằm dưới đáy màn hình, kèm lỗi ngay trên nút. Đặt cuối thẻ `form`. */
export function SaveBar({
  label,
  isBusy,
  message,
}: {
  label: string;
  isBusy: boolean;
  message: string;
}) {
  return (
    <div className="thanh-mua fixed inset-x-0 bottom-0 z-30 border-t-2 border-[var(--color-brand-soft)] bg-white pb-[env(safe-area-inset-bottom)] lg:left-[17rem]">
      <div className="max-w-[46rem] px-4 py-2.5 lg:px-8">
        <p
          role="alert"
          className="mb-2.5 rounded-[var(--radius-control)] bg-[var(--color-accent-warm)] px-3.5 py-2 font-medium empty:hidden"
        >
          {message}
        </p>
        <button
          type="submit"
          aria-disabled={isBusy}
          className={`${mainButton} w-full`}
        >
          {isBusy ? 'Đang lưu…' : label}
        </button>
      </div>
    </div>
  );
}
