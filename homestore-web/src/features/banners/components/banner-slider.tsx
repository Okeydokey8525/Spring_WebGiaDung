'use client';

import React from 'react';
import { useRail } from '@/components/home/use-rail';
import { ArrowIcon } from '@/components/layout/site-icons';

/** Lâu hơn hàng món, để khách kịp đọc câu trên banner. */
const STEP_MS = 6000;

const arrow =
  'hidden h-11 w-11 place-items-center rounded-[var(--radius-control)] bg-white text-[var(--color-brand-hover)] hover:bg-[var(--color-sun)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] lg:grid';

/** Banner lớn lần lượt trượt qua. `children` là các thẻ `<li>`. */
export function BannerSlider({ children }: { children: React.ReactNode }) {
  const { row, count, current, canMove, move, pausing } = useRail(STEP_MS);

  return (
    <div
      {...pausing}
      className="relative min-w-0 overflow-hidden rounded-[var(--radius-surface)]"
    >
      <ul
        ref={row}
        className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
      >
        {children}
      </ul>
      {canMove && (
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Banner trước"
            onClick={() => move(-1)}
            className={arrow}
          >
            <ArrowIcon isLeft />
          </button>
          <span className="rounded-[var(--radius-control)] bg-[var(--color-brand-hover)]/85 px-2.5 py-1 text-[15px] font-bold tabular-nums text-white">
            <span className="sr-only">Banner </span>
            {Math.min(current + 1, count)}/{count}
          </span>
          <button
            type="button"
            aria-label="Banner tiếp theo"
            onClick={() => move(1)}
            className={arrow}
          >
            <ArrowIcon />
          </button>
        </div>
      )}
    </div>
  );
}
