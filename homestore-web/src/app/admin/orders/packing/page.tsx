import type { Metadata } from 'next';
import { PackingPreview } from '@/features/admin/orders/components/packing-preview';

export const metadata: Metadata = { title: 'Phiếu đóng gói' };

export default async function PackingPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string | string[]; batch?: string | string[] }>;
}) {
  const { ids, batch } = await searchParams;
  return <PackingPreview ids={typeof ids === 'string' ? ids : ''} batch={typeof batch === 'string' ? batch : ''} />;
}
