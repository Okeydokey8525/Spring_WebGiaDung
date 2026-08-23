import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AdminOrderDetailContainer } from '@/features/admin/orders/components/admin-order-detail-container';

interface AdminOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: 'Chi tiết đơn hàng | Admin HomeStore',
};

export default async function AdminOrderDetailPage({
  params,
}: AdminOrderDetailPageProps) {
  const { id } = await params;
  const numId = parseInt(id, 10);

  if (isNaN(numId)) {
    notFound();
  }

  return <AdminOrderDetailContainer orderId={numId} />;
}
