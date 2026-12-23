import type { Metadata } from 'next';
import { pageTitle } from '@/features/admin/goods/components/styles';
import { OrderBoard } from '@/features/admin/orders/components/order-board';
import type { OrderTab } from '@/features/admin/orders/data/order-board-api';

export const metadata: Metadata = { title: 'Đơn hàng' };

const TABS: readonly OrderTab[] = [
  'todo',
  'shipping',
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
      <h1 className={pageTitle}>Đơn hàng</h1>
      <OrderBoard
        tab={TABS.find((name) => name === tab) ?? 'todo'}
        query={typeof q === 'string' ? q : ''}
      />
    </>
  );
}
