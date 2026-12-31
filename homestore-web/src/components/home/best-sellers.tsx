'use client';

import React, { useState } from 'react';

const tab =
  'min-h-12 rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] px-4 font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] aria-pressed:bg-[var(--color-brand)] aria-pressed:text-white focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2';

/** Món được đặt nhiều nhất, theo đơn thật. Khoảng nào chưa đủ món thì là null và không có nút. */
export function BestSellers({
  day,
  week,
  month,
}: {
  day: React.ReactNode;
  week: React.ReactNode;
  month: React.ReactNode;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const available = [
    { key: 'day', label: 'Hôm nay', content: day },
    { key: 'week', label: '7 ngày qua', content: week },
    { key: 'month', label: '30 ngày qua', content: month },
  ].filter(({ content }) => Boolean(content));
  const shown = available.find(({ key }) => key === chosen) ?? available[0];
  if (!shown) return null;

  return (
    <section aria-labelledby="ban-chay">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2
          id="ban-chay"
          className="font-editorial text-[34px] font-extrabold leading-[1.05] text-[var(--color-brand)] lg:text-[50px]"
        >
          {available.length > 1 ? 'Bán chạy' : `Bán chạy ${shown.label.toLowerCase()}`}
        </h2>
        {available.length > 1 && (
          <div className="flex flex-wrap gap-2.5">
            {available.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={shown.key === key}
                onClick={() => setChosen(key)}
                className={tab}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {available.map(({ key, content }) => (
        <div key={key} hidden={shown.key !== key}>{content}</div>
      ))}
    </section>
  );
}
