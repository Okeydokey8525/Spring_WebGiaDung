'use client';

import React, { useCallback } from 'react';
import Link from 'next/link';
import { GoodsThumb } from '@/features/admin/goods/components/goods-thumb';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { focusRing } from '@/features/admin/goods/components/styles';
import {
  fetchGoods,
  type GoodsPage,
} from '@/features/admin/goods/data/goods-api';
import { formatVND } from '@/lib/format-currency';
import { cn } from '@/lib/utils/cn';
import {
  type BestSeller,
  fetchSales,
  type Sales,
  type SalesPeriod,
} from '../data/sales-api';
import { rangeText } from '../model/sales-words';
import { SalesChart } from './sales-chart';

const periods: { key: SalesPeriod; label: string }[] = [
  { key: 'day', label: 'Hôm nay' },
  { key: 'week', label: '7 ngày qua' },
  { key: 'last-30-days', label: '30 ngày qua' },
  { key: 'month', label: 'Tháng này' },
  { key: 'last-month', label: 'Tháng trước' },
  { key: 'year', label: 'Năm nay' },
];

const RESTOCK_ROWS = 6;

const heading =
  'font-editorial text-2xl font-extrabold text-[var(--color-brand)]';
const textLink = `inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-medium text-[var(--color-brand)] underline ${focusRing}`;

export function SalesBoard({ period }: { period: SalesPeriod }) {
  const load = useCallback(async () => {
    const [sales, out, low] = await Promise.all([
      fetchSales(period),
      fetchGoods('out', '', 0, RESTOCK_ROWS),
      fetchGoods('low', '', 0, RESTOCK_ROWS),
    ]);
    return { period, sales, out, low };
  }, [period]);

  return (
    <div className="mt-5">
      <Link href="/admin/sales/search" className={textLink}>Xem từ khóa khách tìm</Link>
      <nav
        aria-label="Chọn khoảng thời gian"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {periods.map(({ key, label }) => (
          <Link
            key={key}
            href={`/admin/sales?period=${key}`}
            replace
            scroll={false}
            aria-current={key === period ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius-control)] px-3.5 font-bold',
              key === period
                ? 'bg-[var(--color-brand)] text-white'
                : 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] hover:bg-[#cfe7c6]',
              focusRing
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      <LoadGate load={load}>
        {({ period: shown, sales, out, low }) => (
          // Đổi khoảng thời gian thì giữ số cũ, làm mờ, tới khi có số mới.
          <div
            aria-busy={shown !== period}
            className={cn(
              'mt-5 grid gap-x-14 gap-y-9 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]',
              shown !== period && 'opacity-50'
            )}
          >
            <div className="grid min-w-0 content-start gap-7">
              <Total sales={sales} />
              {(sales.orders > 0 || sales.refunded > 0) && sales.bars.length > 1 && (
                <SalesChart
                  key={sales.from + sales.to}
                  bars={sales.bars}
                  byMonth={sales.byMonth}
                />
              )}
            </div>
            <div className="grid content-start gap-9">
              {sales.bestSellers.length > 0 && (
                <BestSellers goods={sales.bestSellers} />
              )}
              <MostViewed sales={sales} />
              <Restock out={out} low={low} />
            </div>
          </div>
        )}
      </LoadGate>
    </div>
  );
}

function MostViewed({ sales }: { sales: Sales }) {
  return (
    <section>
      <h2 className={heading}>Món được xem nhiều</h2>
      <p className="mt-1 text-sm">
        {(sales.totalProductViews ?? 0).toLocaleString('vi-VN')} lượt mở trang chi tiết các món đang bán.
        Một khách có thể mở nhiều lần.
      </p>
      <ol className="mt-2">
        {sales.mostViewed?.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-2 border-b border-[var(--color-border)]">
            <Link href={`/products/${item.slug}`} className={textLink}>{item.name}</Link>
            <span className="shrink-0">{item.views.toLocaleString('vi-VN')} lượt</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Total({ sales }: { sales: Sales }) {
  const difference = sales.netSales - sales.previousNetSales;
  const range =
    (sales.from === sales.to ? '' : 'từ ') + rangeText(sales.from, sales.to);

  return (
    <section>
      <h2 className="text-lg font-medium">Doanh thu ròng {range}</h2>
      <p className={cn(
        'mt-1 break-words font-editorial text-[44px] font-extrabold leading-none lg:text-[64px]',
        sales.netSales < 0 ? 'text-[var(--color-price)]' : 'text-[var(--color-brand)]'
      )}>
        {formatVND(sales.netSales)}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div className="min-w-0 rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] px-3 py-2.5 sm:px-4">
          <dt className="text-sm font-medium">Tiền hàng</dt>
          <dd className="mt-0.5 break-words text-xl font-bold tabular-nums">{formatVND(sales.sales)}</dd>
        </div>
        <div className="min-w-0 rounded-[var(--radius-surface)] border border-[var(--color-border)] px-3 py-2.5 sm:px-4">
          <dt className="text-sm font-medium">Tiền đã hoàn</dt>
          <dd className="mt-0.5 break-words text-xl font-bold tabular-nums">{formatVND(sales.refunded)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-[var(--color-muted)]">
        Doanh thu ròng bằng tiền hàng sau giảm giá trừ tiền đã hoàn. Các số liệu đã loại phí giao hàng và đơn hủy.
        Tiền hàng tính theo ngày đặt, tiền hoàn tính theo ngày chốt phiếu hoàn tiền.
      </p>

      <ul className="mt-4 grid gap-1.5 text-[17px]">
        <li>
          {sales.orders} đơn đã nhận
          {sales.cancelled > 0 && `, ${sales.cancelled} đơn bị hủy`}
        </li>
        {sales.notPaid > 0 && (
          <li>
            Tiền hàng của đơn chưa thu đủ{' '}
            <strong className="text-[var(--color-price)]">
              {formatVND(sales.notPaid)}
            </strong>
          </li>
        )}
        {(sales.previousSales > 0 || sales.previousNetSales !== 0) && (
          <li>
            <strong>
              {difference === 0
                ? 'Bằng'
                : `${difference > 0 ? 'Nhiều hơn' : 'Ít hơn'} ${formatVND(Math.abs(difference))}`}
            </strong>{' '}
            so với{' '}
            {rangeText(sales.previousFrom, sales.previousTo, sales.byMonth)}
          </li>
        )}
      </ul>

      {sales.waiting.orders > 0 && (
        <Link
          href="/admin/orders"
          className={`mt-4 block max-w-xl rounded-[var(--radius-surface)] bg-[var(--color-accent-warm)] px-4 py-3 text-[17px] hover:bg-[#ffd2d7] ${focusRing}`}
        >
          Còn <strong>{sales.waiting.orders} đơn chờ gọi khách</strong>, tiền
          hàng {formatVND(sales.waiting.amount)}, chưa tính vào số trên.
        </Link>
      )}
    </section>
  );
}

function stockText({ left, soldOut, runningLow }: BestSeller): string {
  if (left === null) return 'Đã gỡ khỏi shop';
  if (soldOut) return 'Hết hàng';
  return `Còn ${left.toLocaleString('vi-VN')}${runningLow ? ', sắp hết' : ''}`;
}

function BestSellers({ goods }: { goods: BestSeller[] }) {
  return (
    <section>
      <h2 className={heading}>Bán chạy</h2>
      <ol>
        {goods.map((item) => (
          <GoodsLine
            key={item.id}
            href={item.left === null ? null : `/admin/products/${item.id}`}
            imageUrl={item.imageUrl}
            name={item.name}
            stock={stockText(item)}
            isShort={item.left !== null && (item.soldOut || item.runningLow)}
          >
            <span className="block font-bold">
              Bán {item.quantity.toLocaleString('vi-VN')}
            </span>
            <span className="block text-[15px]">{formatVND(item.sales)}</span>
          </GoodsLine>
        ))}
      </ol>
    </section>
  );
}

function Restock({ out, low }: { out: GoodsPage; low: GoodsPage }) {
  const rows = [...out.items, ...low.items].slice(0, RESTOCK_ROWS);

  return (
    <section>
      <h2 className={heading}>Cần nhập thêm</h2>
      {rows.length === 0 && (
        <p className="mt-2 text-[17px]">Món nào đang bán cũng còn đủ hàng.</p>
      )}
      <ul>
        {rows.map((row) => (
          <GoodsLine
            key={row.id}
            href={`/admin/products/${row.id}`}
            imageUrl={row.imageUrl}
            name={row.name}
            stock={
              row.soldOut
                ? 'Hết hàng'
                : `Còn ${row.quantity.toLocaleString('vi-VN')}, sắp hết`
            }
            isShort
          />
        ))}
      </ul>
      <p className="mt-1 flex flex-wrap gap-x-5">
        {out.total > 0 && (
          <Link href="/admin/products?tab=out" className={textLink}>
            Xem {out.total} món hết hàng
          </Link>
        )}
        {low.total > 0 && (
          <Link href="/admin/products?tab=low" className={textLink}>
            Xem {low.total} món sắp hết
          </Link>
        )}
      </p>
    </section>
  );
}

function GoodsLine({
  href,
  imageUrl,
  name,
  stock,
  isShort,
  children,
}: {
  href: string | null;
  imageUrl: string | null;
  name: string;
  stock: string;
  isShort: boolean;
  children?: React.ReactNode;
}) {
  const content = (
    <>
      <GoodsThumb imageUrl={imageUrl} name={name} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 break-words text-[17px] font-medium leading-snug">
          {name}
        </span>
        <span
          className={cn(
            'block text-[15px]',
            isShort
              ? 'font-bold text-[var(--color-price)]'
              : 'text-[var(--color-muted)]'
          )}
        >
          {stock}
        </span>
      </span>
      {children && <span className="shrink-0 text-right">{children}</span>}
    </>
  );
  const line = 'flex items-center gap-3 rounded-[var(--radius-control)]';

  return (
    <li className="border-b-2 border-[var(--color-brand-soft)] py-3">
      {href ? (
        <Link href={href} className={`${line} ${focusRing}`}>
          {content}
        </Link>
      ) : (
        <div className={line}>{content}</div>
      )}
    </li>
  );
}
