import type { Metadata } from 'next';
import Link from 'next/link';
import { mainButton, outlineButton, pageTitle } from '@/features/admin/goods/components/styles';
import { OrderBoard } from '@/features/admin/orders/components/order-board';
import type { OrderTab } from '@/features/admin/orders/data/order-board-api';

export const metadata: Metadata = { title: 'Đơn hàng' };

const TABS: readonly OrderTab[] = [
  'todo',
  'send',
  'shipping',
  'returning',
  'done',
  'cancelled',
  'all',
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tab, q } = await searchParams;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={pageTitle}>Đơn hàng</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/orders/reconciliation" className={outlineButton}>Đối soát tiền đơn</Link>
          <Link href="/admin/orders/new" className={mainButton}>Tạo đơn ngoài website</Link>
        </div>
      </div>
      <OrderBoard
        tab={TABS.find((name) => name === tab) ?? 'todo'}
        query={typeof q === 'string' ? q : ''}
      />
    </>
  );
}
