'use client';

import React, { useRef } from 'react';
import { CloseIcon } from '@/components/layout/site-icons';

/** Bảng lọc trên điện thoại. Chọn xong bảng vẫn mở để chọn tiếp, nút dưới cùng cho biết còn mấy món. */
export function FilterPanel({
  activeCount,
  total,
  children,
}: {
  activeCount: number;
  total: number;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className="min-h-12 rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] px-4 font-bold text-[var(--color-brand)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]"
      >
        {activeCount > 0 ? `Lọc (${activeCount})` : 'Lọc'}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="bang-loc-ten"
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="mx-0 mb-0 mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[var(--radius-surface)] bg-white p-0 text-[var(--color-primary)] backdrop:bg-[#0f4634]/60"
      >
        <div className="flex items-center justify-between py-2 pl-4 pr-2">
          <h2
            id="bang-loc-ten"
            className="font-editorial text-[26px] font-extrabold leading-none text-[var(--color-brand)]"
          >
            Lọc món
          </h2>
          <button
            type="button"
            onClick={close}
            className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-control)] px-3 font-bold focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]"
          >
            Đóng
            <CloseIcon aria-hidden="true" width={22} height={22} />
          </button>
        </div>

        <div className="px-4 pb-5 pt-2">{children}</div>

        <div className="sticky bottom-0 bg-white px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2">
          <button
            type="button"
            onClick={close}
            className="min-h-[52px] w-full rounded-[var(--radius-control)] bg-[var(--color-brand)] px-5 font-bold text-white focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2"
          >
            {total > 0 ? `Xem ${total} món` : 'Không có món nào khớp'}
          </button>
        </div>
      </dialog>
    </>
  );
}
