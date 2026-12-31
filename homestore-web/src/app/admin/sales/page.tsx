import type { Metadata } from 'next';
import { pageTitle } from '@/features/admin/goods/components/styles';
import { SalesBoard } from '@/features/admin/sales/components/sales-board';
import type { SalesPeriod } from '@/features/admin/sales/data/sales-api';

export const metadata: Metadata = { title: 'Số liệu' };

const PERIODS: readonly SalesPeriod[] = ['day', 'week', 'last-30-days', 'month', 'last-month', 'year'];

export default async function AdminSalesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { period } = await searchParams;

  return (
    <>
      <h1 className={pageTitle}>Số liệu</h1>
      <SalesBoard period={PERIODS.find((name) => name === period) ?? 'month'} />
    </>
  );
}
