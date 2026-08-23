import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminCustomersTable } from '@/features/admin/customers/components/admin-customers-table';

export const metadata: Metadata = {
  title: 'Quản lý Khách hàng | Admin HomeStore',
};

export default function AdminCustomersPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Thương mại"
        title="Quản lý Khách hàng & Thành viên"
        description="Theo dõi danh sách khách hàng, thống kê số lượng đơn hàng, tổng chi tiêu và quản lý quyền truy cập tài khoản."
      />

      <AdminCustomersTable />
    </div>
  );
}
