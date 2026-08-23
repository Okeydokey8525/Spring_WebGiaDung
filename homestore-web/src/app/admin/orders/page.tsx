import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { OrderFlow } from '@/components/admin/commerce/order-flow';
import { AdminOrdersTable } from '@/features/admin/orders/components/admin-orders-table';

export const metadata: Metadata = {
  title: 'Quản lý Đơn hàng | Admin HomeStore',
};

export default function AdminOrdersPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Thương mại"
        title="Quản lý Đơn hàng"
        description="Theo dõi, xác nhận, xử lý đóng gói và vận chuyển các đơn hàng của khách hàng."
      />

      <OrderFlow />

      <AdminOrdersTable />
    </div>
  );
}
