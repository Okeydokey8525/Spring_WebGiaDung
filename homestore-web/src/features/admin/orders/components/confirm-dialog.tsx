'use client';

import React, { useEffect, useRef } from 'react';
import {
  mainButton,
  outlineButton,
} from '@/features/admin/goods/components/styles';

/** Hỏi lại trước việc không quay lui được. Chỉ dựng khi cần hỏi; đóng thì gọi `onClose`. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="hoi-lai"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="mx-auto mb-0 mt-auto w-full max-w-none rounded-t-[var(--radius-surface)] bg-white text-[var(--color-primary)] backdrop:bg-black/50 sm:mb-auto sm:max-w-md sm:rounded-[var(--radius-surface)]"
    >
      <div className="grid gap-3 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:pb-6">
        <h2
          id="hoi-lai"
          className="font-editorial text-[26px] font-extrabold leading-tight text-[var(--color-brand)]"
        >
          {title}
        </h2>
        <div className="text-[17px]">{children}</div>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            dialog.current?.close();
          }}
          className={`${mainButton} mt-1`}
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className={outlineButton}
        >
          Quay lại
        </button>
      </div>
    </dialog>
  );
}
