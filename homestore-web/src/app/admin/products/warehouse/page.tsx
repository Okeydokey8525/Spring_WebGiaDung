import { Warehouse, warehouseTabs } from '@/features/admin/goods/components/warehouse';
import { SKU_FORMAT } from '@/features/admin/goods/model/goods-import';

export const metadata = { title: 'Kho theo SKU' };

export default async function Page({ searchParams }: {
  searchParams: Promise<{ low?: string; tab?: string; q?: string; skus?: string }>;
}) {
  const { low, tab, q, skus } = await searchParams;
  const initialTab = ['receipts', 'prices', 'suppliers', 'counts'].includes(tab ?? '')
    ? tab as keyof typeof warehouseTabs : 'stock';
  const initialQuery = typeof q === 'string' ? q.slice(0, 80) : '';
  const initialSkus = typeof skus === 'string'
    ? [...new Set(skus.split(',').slice(0, 50).filter((sku) => SKU_FORMAT.test(sku)))] : [];
  return <Warehouse key={JSON.stringify([low, initialTab, initialQuery, initialSkus])} initialLow={low === '1'}
    initialTab={initialTab} initialQuery={initialQuery} initialSkus={initialSkus} />;
}
