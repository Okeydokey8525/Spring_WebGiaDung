'use client';

import React from 'react';
import { useRail } from '@/components/home/use-rail';
import { ArrowIcon } from '@/components/layout/site-icons';

/** Lâu hơn hàng món, để khách kịp đọc câu trên banner. */
const STEP_MS = 6000;

const arrow =
  'absolute top-[calc(50%_-_1.75rem)] grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-[var(--color-brand-hover)] shadow-md hover:bg-[var(--color-sun)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]';

/** Banner lớn lần lượt trượt qua. `children` là các thẻ `<li>`. */
export function BannerSlider({ children }: { children: React.ReactNode }) {
  const { row, canMove, move, pausing } = useRail(STEP_MS);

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
        <>
          <button
            type="button"
            aria-label="Banner trước"
            onClick={() => move(-1)}
            className={`${arrow} left-2 lg:left-3`}
          >
            <ArrowIcon isLeft />
          </button>
          <button
            type="button"
            aria-label="Banner tiếp theo"
            onClick={() => move(1)}
            className={`${arrow} right-2 lg:right-3`}
          >
            <ArrowIcon />
          </button>
        </>
      )}
    </div>
  );
}
