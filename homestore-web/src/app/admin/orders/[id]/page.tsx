import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OrderWork } from '@/features/admin/orders/components/order-work';

export const metadata: Metadata = { title: 'Đơn hàng' };

export default async function AdminOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return <OrderWork key={id} id={id} />;
}
