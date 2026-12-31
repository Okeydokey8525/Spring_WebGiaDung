'use client';

import React from 'react';
import Link from 'next/link';
import { useAdminUser } from '@/components/admin/admin-user';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import {
  focusRing,
  mainButton,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import { fetchGoods } from '@/features/admin/goods/data/goods-api';
import { OrderRows } from '@/features/admin/orders/components/order-board';
import { fetchOrderBoard } from '@/features/admin/orders/data/order-board-api';
import { SalesChart } from '@/features/admin/sales/components/sales-chart';
import { fetchSales } from '@/features/admin/sales/data/sales-api';
import { adminOtherNavigation, mayOpen } from '@/lib/config/admin-navigation';
import { adminRequest } from '@/features/admin/request';
import { formatVND } from '@/lib/format-currency';
import { cn } from '@/lib/utils/cn';

const WAITING_ROWS = 5;

const heading =
  'font-editorial text-2xl font-extrabold text-[var(--color-brand)]';
const textLink = `inline-flex min-h-11 items-center rounded-[var(--radius-control)] text-[17px] font-medium text-[var(--color-brand)] underline ${focusRing}`;

const loadOrders = () => fetchOrderBoard('todo', '', 0, WAITING_ROWS);
const loadPending = () => adminRequest<{ count: number }>('/feedback/pending');
const loadGoods = () => fetchGoods('all', '', 0, 1);
const loadSales = async () => {
  const [week, month] = await Promise.all([
    fetchSales('week'),
    fetchSales('month'),
  ]);
  return { week, month };
};

/** Mỗi khối tự tải, khối này hỏng thì khối kia vẫn xem được. Phần không được giao thì không hiện. */
export function TodayBoard() {
  const user = useAdminUser();
  const hasOrders = mayOpen(user, { part: 'ORDERS' });
  const hasGoods = mayOpen(user, { part: 'GOODS' });
  const hasSales = mayOpen(user, { part: 'SALES' });

  const hasCustomers = mayOpen(user, { part: 'CUSTOMERS' });

  if (!hasOrders && !hasGoods && !hasSales && !hasCustomers)
    return (
      <ul className="grid max-w-2xl gap-2.5">
        {adminOtherNavigation
          .filter((item) => item.part && mayOpen(user, item))
          .map(({ href, label }) => (
            <li key={href}>
              <Link href={href} className={`${outlineButton} w-full`}>
                {label}
              </Link>
            </li>
          ))}
      </ul>
    );

  return (
    <div className="grid gap-x-14 gap-y-10 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      {hasOrders && <Orders />}
      {(hasGoods || hasSales || hasCustomers) && (
        <div className="grid content-start gap-10">
          {hasCustomers && <section>
            <h2 className={heading}>Hộp thư khách</h2>
            <LoadGate load={loadPending}>{({ count }) => <Counts>
              <Count count={count} label="Chờ xử lý" href="/admin/feedback?waiting=1" isUrgent />
            </Counts>}</LoadGate>
          </section>}
          {hasSales && <Money />}
          {hasGoods && <Goods />}
        </div>
      )}
    </div>
  );
}

function Orders() {
  return (
    <section>
      <h2 className={heading}>Đơn hàng</h2>
      <LoadGate load={loadOrders}>
        {({ items, counts, total }) => (
          <>
            <Counts>
              <Count
                count={counts.call}
                label="Chờ gọi khách"
                href="/admin/orders"
                isUrgent
              />
              <Count
                count={counts.send}
                label="Chờ gói và gửi"
                href="/admin/orders?tab=send"
              />
              <Count
                count={counts.shipping}
                label="Đang giao"
                href="/admin/orders?tab=shipping"
              />
              <Count
                count={counts.returning}
                label="Hàng hoàn"
                href="/admin/orders?tab=returning"
              />
              <Count
                count={counts.done}
                label="Đã giao xong"
                href="/admin/orders?tab=done"
              />
              <Count
                count={counts.cancelled + counts.refund}
                label="Đã hủy"
                href="/admin/orders?tab=cancelled"
              />
              <Count
                count={counts.refund}
                label="Phải trả lại tiền"
                href="/admin/orders"
                isUrgent
              />
            </Counts>

            {items.length > 0 ? (
              <>
                <h3 className="mt-7 text-lg font-bold">Làm trước</h3>
                <OrderRows rows={items} showStage />
                <Link href="/admin/orders" className={`${textLink} mt-2`}>
                  Xem {total} đơn cần làm
                </Link>
              </>
            ) : (
              <p className="mt-4 text-[17px]">Không còn đơn nào phải làm.</p>
            )}
          </>
        )}
      </LoadGate>
    </section>
  );
}

function Money() {
  return (
    <section>
      <h2 className={heading}>Tiền hàng bán được</h2>
      <LoadGate load={loadSales}>
        {({ week, month }) => {
          const today = week.bars[week.bars.length - 1];
          return (
            <>
              <dl className="mt-3 grid gap-2 text-[17px]">
                <Amount
                  name="Hôm nay"
                  sales={today?.sales ?? 0}
                  orders={today?.orders ?? 0}
                />
                <Amount
                  name="7 ngày qua"
                  sales={week.sales}
                  orders={week.orders}
                />
                <Amount
                  name="Tháng này"
                  sales={month.sales}
                  orders={month.orders}
                />
              </dl>
              {week.orders > 0 && (
                <div className="mt-5">
                  <SalesChart bars={week.bars} byMonth={false} />
                </div>
              )}
              <Link href="/admin/sales" className={textLink}>
                Xem số liệu đầy đủ
              </Link>
            </>
          );
        }}
      </LoadGate>
    </section>
  );
}

function Goods() {
  return (
    <section>
      <h2 className={heading}>Hàng hóa</h2>
      <LoadGate load={loadGoods}>
        {({ counts }) => (
          <Counts>
            <Count
              count={counts.out}
              label="Đã hết hàng"
              href="/admin/products/warehouse"
              isUrgent
            />
            <Count
              count={counts.low}
              label="Sắp hết"
              href="/admin/products/warehouse?low=1"
            />
            <Count
              count={counts.selling}
              label="Đang bán"
              href="/admin/products?tab=selling"
            />
          </Counts>
        )}
      </LoadGate>
      <Link
        href="/admin/products/new"
        className={`${mainButton} mt-4 w-full sm:w-auto`}
      >
        Đăng món mới
      </Link>
    </section>
  );
}

function Amount({
  name,
  sales,
  orders,
}: {
  name: string;
  sales: number;
  orders: number;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-[var(--color-brand-soft)] pb-2">
      <dt>{name}</dt>
      <dd>
        <strong className="text-xl text-[var(--color-brand)]">
          {formatVND(sales)}
        </strong>
        , {orders.toLocaleString('vi-VN')} đơn
      </dd>
    </div>
  );
}

const Counts = ({ children }: { children: React.ReactNode }) => (
  <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">{children}</ul>
);

function Count({
  count,
  label,
  href,
  isUrgent = false,
}: {
  count: number;
  label: string;
  href: string;
  isUrgent?: boolean;
}) {
  const isHot = isUrgent && count > 0;
  return (
    <li>
      <Link
        href={href}
        className={cn(
          'flex h-full min-h-24 flex-col justify-center rounded-[var(--radius-surface)] px-4 py-3',
          isHot
            ? 'bg-[var(--color-accent-warm)] hover:bg-[#ffd2d7]'
            : 'bg-[var(--color-surface-subtle)] hover:bg-[var(--color-brand-soft)]',
          focusRing
        )}
      >
        <span
          className={cn(
            'font-editorial text-[36px] font-extrabold leading-none',
            isHot ? 'text-[var(--color-price)]' : 'text-[var(--color-brand)]'
          )}
        >
          {count.toLocaleString('vi-VN')}
        </span>
        <span className="mt-1.5 text-[17px] font-medium leading-snug">
          {label}
        </span>
      </Link>
    </li>
  );
}
