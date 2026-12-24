import React from 'react';
import { cn } from '@/lib/utils/cn';

/** Mức giảm đã làm tròn xuống ở máy chủ. Dưới 1% thì không gắn nhãn. */
export function DiscountTag({
  percent,
  isUpTo = false,
  className,
}: {
  percent: number | null | undefined;
  /** Các loại giảm khác nhau: ghi "đến". */
  isUpTo?: boolean;
  className?: string;
}) {
  if (!percent) return null;
  return (
    <span
      className={cn(
        'rounded-[6px] bg-[var(--color-price)] px-2 py-1 font-bold leading-none text-white',
        className
      )}
    >
      Giảm {isUpTo && 'đến '}
      {percent}%
    </span>
  );
}
