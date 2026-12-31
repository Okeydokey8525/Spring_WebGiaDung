import type { Metadata } from 'next';
import { GoodsImport } from '@/features/admin/goods/components/goods-import';

export const metadata: Metadata = { title: 'Nhập hàng loạt' };

export default async function AdminGoodsImportPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; plan?: string }>;
}) {
  const { tab, plan } = await searchParams;
  const planned = typeof plan === 'string' ? plan.split(',').slice(0, 50)
    .map((line) => /^([A-Za-z0-9][A-Za-z0-9._/-]{0,79}):(\d{1,7})$/.exec(line))
    .flatMap((match) => match ? [match[1] + '\t' + match[2]] : []).join('\n') : '';
  return <GoodsImport initialRestock={tab === 'receipt'} initialPlan={planned} />;
}
