'use client';

import React, { useEffect } from 'react';
import { Container } from '@/components/ui';

export function CatalogError({
  title,
  error,
  onRetry,
}: {
  title: string;
  error: Error;
  onRetry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container className="py-8 lg:py-14">
      <div className="rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] p-5 lg:p-8">
        <h1 className="text-balance font-editorial text-[27px] font-bold leading-[1.1] text-[var(--color-brand)] lg:text-[34px]">
          {title}
        </h1>
        <p className="mt-2 max-w-[56ch]">
          Mạng hoặc máy chủ của shop đang trục trặc. Đợi một chút rồi tải lại.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 min-h-14 w-full rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] bg-white px-8 font-bold text-[var(--color-brand)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] sm:w-auto"
        >
          Tải lại
        </button>
      </div>
    </Container>
  );
}
