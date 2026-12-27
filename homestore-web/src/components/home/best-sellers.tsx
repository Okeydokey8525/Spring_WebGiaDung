'use client';

import React, { useState } from 'react';

const tab =
  'min-h-12 rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] px-4 font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] aria-pressed:bg-[var(--color-brand)] aria-pressed:text-white focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2';

/** Món được đặt nhiều nhất, theo đơn thật. Khoảng nào chưa đủ món thì là null và không có nút. */
export function BestSellers({
  week,
  month,
}: {
  week: React.ReactNode;
  month: React.ReactNode;
}) {
  const [shown, setShown] = useState<'week' | 'month'>(week ? 'week' : 'month');
  if (!week && !month) return null;
  const hasBoth = Boolean(week && month);

  return (
    <section aria-labelledby="ban-chay">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2
          id="ban-chay"
          className="font-editorial text-[34px] font-extrabold leading-[1.05] text-[var(--color-brand)] lg:text-[50px]"
        >
          {hasBoth
            ? 'Bán chạy'
            : week
              ? 'Bán chạy tuần qua'
              : 'Bán chạy tháng qua'}
        </h2>
        {hasBoth && (
          <div className="flex gap-2.5">
            {(['week', 'month'] as const).map((period) => (
              <button
                key={period}
                type="button"
                aria-pressed={shown === period}
                onClick={() => setShown(period)}
                className={tab}
              >
                {period === 'week' ? 'Tuần qua' : 'Tháng qua'}
              </button>
            ))}
          </div>
        )}
      </div>
      <div hidden={shown !== 'week'}>{week}</div>
      <div hidden={shown !== 'month'}>{month}</div>
    </section>
  );
}
