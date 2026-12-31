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

  const highest = Math.max(...bars.map(({ netSales }) => netSales));
  const lowest = Math.min(...bars.map(({ netSales }) => netSales));
  const top = highest > 0 || lowest >= 0 ? axisTop(highest) : 0;
  const bottom = lowest < 0 ? -axisTop(-lowest) : 0;
  const ticks = [top, top > 0 && bottom < 0 ? 0 : (top + bottom) / 2, bottom];
  const position = (amount: number) => `${((amount - bottom) / (top - bottom)) * 100}%`;
  const current = picked ?? bars.findIndex(({ netSales }) =>
    Math.abs(netSales) === Math.max(Math.abs(highest), Math.abs(lowest))
  );
  const bar = bars[current];
  const readout = `${barName(bar.start, byMonth)} · ${formatVND(bar.netSales)} · ${bar.orders}\u00a0đơn`;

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
      <h2 className="text-lg font-bold">Doanh thu ròng theo {byMonth ? 'tháng' : 'ngày'}</h2>
      <p className="mt-1 min-h-7 text-sm tabular-nums">{readout}</p>

      <div className="mt-4 grid grid-cols-[3.25rem_minmax(0,1fr)] text-[13px] text-[var(--color-muted)]">
        <div className="relative h-44 lg:h-56" aria-hidden="true">
          {ticks.map((amount) => (
            <span
              key={amount}
              style={{ bottom: position(amount) }}
              className="absolute right-2 translate-y-1/2 whitespace-nowrap"
            >
              {compactMoney(amount)}
            </span>
          ))}
        </div>

        <div
          role="slider"
          tabIndex={0}
          aria-label={byMonth ? 'Doanh thu ròng từng tháng' : 'Doanh thu ròng từng ngày'}
          aria-valuemin={1}
          aria-valuemax={bars.length}
          aria-valuenow={current + 1}
          aria-valuetext={readout}
          onPointerDown={pickAt}
          onPointerMove={pickAt}
          onKeyDown={pickByKey}
          className={`relative flex h-44 cursor-pointer touch-pan-y lg:h-56 ${focusRing}`}
        >
          {ticks.map((amount) => (
            <span
              key={amount}
              style={{ bottom: position(amount) }}
              className="absolute inset-x-0 h-px bg-[var(--color-border)]"
            />
          ))}
          {bars.map(({ start, netSales }, index) => (
            <span
              key={start}
              className={cn(
                'relative flex min-w-0 flex-1 items-end justify-center',
                index === current && 'bg-[var(--color-brand-soft)]'
              )}
            >
              <span
                data-bar={netSales}
                style={{
                  bottom: position(Math.min(0, netSales)),
                  height: `${(Math.abs(netSales) / (top - bottom)) * 100}%`,
                }}
                className={cn(
                  'absolute w-[calc(100%-2px)] max-w-6',
                  netSales < 0
                    ? 'rounded-b-[4px] bg-[var(--color-price)]'
                    : 'rounded-t-[4px] bg-[var(--color-brand)]'
                )}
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
        <div className="overflow-x-auto">
          <table className="mt-1 w-full text-left text-sm">
            <thead>
              <tr className="border-b-2 border-[var(--color-brand-soft)]">
                <th scope="col" className="py-2 font-bold">{byMonth ? 'Tháng' : 'Ngày'}</th>
                <th scope="col" className="py-2 pl-2 text-right font-bold">Đơn</th>
                <th scope="col" className="py-2 pl-2 text-right font-bold">Tiền hàng</th>
                <th scope="col" className="py-2 pl-2 text-right font-bold">Tiền hoàn</th>
                <th scope="col" className="py-2 pl-2 text-right font-bold">Doanh thu ròng</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {bars
                .filter(({ orders, refunded }) => orders > 0 || refunded > 0)
                .map(({ start, sales, refunded, netSales, orders }) => (
                  <tr
                    key={start}
                    className="border-b border-[var(--color-brand-soft)]"
                  >
                    <th scope="row" className="py-2 font-medium">{barName(start, byMonth)}</th>
                    <td className="py-2 pl-2 text-right">{orders}</td>
                    <td className="whitespace-nowrap py-2 pl-2 text-right">{formatVND(sales)}</td>
                    <td className="whitespace-nowrap py-2 pl-2 text-right">{formatVND(refunded)}</td>
                    <td className="whitespace-nowrap py-2 pl-2 text-right">{formatVND(netSales)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
