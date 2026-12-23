'use client';

import React, { useState } from 'react';
import { focusRing } from '@/features/admin/goods/components/styles';
import { formatVND } from '@/lib/format-currency';
import { cn } from '@/lib/utils/cn';
import type { SalesBar } from '../data/sales-api';
import { axisTop, barName, barTick, compactMoney } from '../model/sales-words';

/** Trên điện thoại mỗi cột chỉ rộng chừng 11px, nên chạm hay kéo ở đâu trong khung cũng chọn cột gần nhất. */
export function SalesChart({
  bars,
  byMonth,
}: {
  bars: SalesBar[];
  byMonth: boolean;
}) {
  const [picked, setPicked] = useState<number | null>(null);

  const highest = Math.max(...bars.map(({ sales }) => sales));
  const top = axisTop(highest);
  const current = picked ?? bars.findIndex(({ sales }) => sales === highest);
  const bar = bars[current];
  const readout = `${barName(bar.start, byMonth)}: ${formatVND(bar.sales)}, ${bar.orders}\u00a0đơn`;

  const pickAt = (event: React.PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - left) / width) * bars.length);
    setPicked(Math.min(Math.max(index, 0), bars.length - 1));
  };

  const pickByKey = (event: React.KeyboardEvent) => {
    const next = {
      ArrowLeft: current - 1,
      ArrowDown: current - 1,
      ArrowRight: current + 1,
      ArrowUp: current + 1,
      Home: 0,
      End: bars.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setPicked(Math.min(Math.max(next, 0), bars.length - 1));
  };

  return (
    <div>
      <p className="min-h-7 text-[17px]">
        {picked === null && 'Nhiều nhất: '}
        <span className="font-bold">{readout}</span>
      </p>

      <div className="mt-4 grid grid-cols-[3.25rem_minmax(0,1fr)] text-[13px] text-[var(--color-muted)]">
        <div className="relative h-44 lg:h-56" aria-hidden="true">
          {[1, 0.5, 0].map((share) => (
            <span
              key={share}
              style={{ bottom: `${share * 100}%` }}
              className="absolute right-2 translate-y-1/2 whitespace-nowrap"
            >
              {compactMoney(top * share)}
            </span>
          ))}
        </div>

        <div
          role="slider"
          tabIndex={0}
          aria-label={byMonth ? 'Tiền bán từng tháng' : 'Tiền bán từng ngày'}
          aria-valuemin={1}
          aria-valuemax={bars.length}
          aria-valuenow={current + 1}
          aria-valuetext={readout}
          onPointerDown={pickAt}
          onPointerMove={pickAt}
          onKeyDown={pickByKey}
          className={`relative flex h-44 cursor-pointer touch-pan-y lg:h-56 ${focusRing}`}
        >
          {[1, 0.5, 0].map((share) => (
            <span
              key={share}
              style={{ bottom: `${share * 100}%` }}
              className="absolute inset-x-0 h-px bg-[var(--color-border)]"
            />
          ))}
          {bars.map(({ start, sales }, index) => (
            <span
              key={start}
              className={cn(
                'relative flex min-w-0 flex-1 items-end justify-center',
                index === current && 'bg-[var(--color-brand-soft)]'
              )}
            >
              <span
                data-bar={sales}
                style={{ height: `${(sales / top) * 100}%` }}
                className="w-[calc(100%-2px)] max-w-6 rounded-t-[4px] bg-[var(--color-brand)]"
              />
            </span>
          ))}
        </div>

        <span />
        <div className="flex pt-1.5" aria-hidden="true">
          {bars.map(({ start }) => (
            <span key={start} className="flex min-w-0 flex-1 justify-center">
              <span className="shrink-0">
                {barTick(start, byMonth, bars.length)}
              </span>
            </span>
          ))}
        </div>
      </div>

      <details className="mt-3">
        <summary
          className={`inline-flex min-h-11 cursor-pointer items-center rounded-[var(--radius-control)] font-medium text-[var(--color-brand)] underline ${focusRing}`}
        >
          Xem bằng bảng
        </summary>
        <table className="mt-1 w-full max-w-md text-left">
          <thead>
            <tr className="border-b-2 border-[var(--color-brand-soft)]">
              <th className="py-2 font-bold">{byMonth ? 'Tháng' : 'Ngày'}</th>
              <th className="py-2 text-right font-bold">Số đơn</th>
              <th className="py-2 text-right font-bold">Tiền hàng</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {bars
              .filter(({ orders }) => orders > 0)
              .map(({ start, sales, orders }) => (
                <tr
                  key={start}
                  className="border-b border-[var(--color-brand-soft)]"
                >
                  <td className="py-2">{barName(start, byMonth)}</td>
                  <td className="py-2 text-right">{orders}</td>
                  <td className="py-2 text-right">{formatVND(sales)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
