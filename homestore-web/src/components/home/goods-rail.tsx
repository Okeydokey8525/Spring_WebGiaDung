'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowIcon } from '@/components/layout/site-icons';
import { useRail } from './use-rail';

const STEP_MS = 4000;

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2';
const arrow = `grid h-[50px] w-[50px] place-items-center rounded-[var(--radius-control)] bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-hover)] ${focusRing}`;

/** Hàng món tự nhích từng món, kèm nút trái phải và "Xem tất cả". */
export function GoodsRail({
  label,
  allHref,
  children,
}: {
  label: string;
  /** Thiếu thì không có nút "Xem tất cả". */
  allHref?: string;
  children: React.ReactNode;
}) {
  const { row, canMove, move, pausing } = useRail(STEP_MS);

  return (
    <div {...pausing} className="mt-4">
      <ul
        ref={row}
        aria-label={label}
        className="hang-mon flex snap-x snap-mandatory gap-2.5 overflow-x-auto py-1 [scrollbar-width:none] lg:gap-4"
      >
        {React.Children.map(children, (child) => (
          <li className="shrink-0 snap-start">{child}</li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-center gap-3">
        {canMove && (
          <button
            type="button"
            aria-label="Món trước"
            onClick={() => move(-1)}
            className={arrow}
          >
            <ArrowIcon isLeft />
          </button>
        )}
        {allHref && (
          <Link
            href={allHref}
            aria-label={`Xem tất cả ${label.toLocaleLowerCase('vi-VN')}`}
            className={`inline-flex min-h-[50px] items-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] px-6 font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] ${focusRing}`}
          >
            Xem tất cả
          </Link>
        )}
        {canMove && (
          <button
            type="button"
            aria-label="Món tiếp theo"
            onClick={() => move(1)}
            className={arrow}
          >
            <ArrowIcon />
          </button>
        )}
      </div>
    </div>
  );
}
