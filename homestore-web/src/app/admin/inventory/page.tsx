import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminInventoryTable } from '@/features/admin/inventory/components/admin-inventory-table';

export const metadata: Metadata = {
  title: 'Quản lý Tồn kho | Admin HomeStore',
};

export default function AdminInventoryPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Thương mại"
        title="Quản lý Tồn kho & Nhập Xuất"
        description="Theo dõi lượng hàng tồn thực tế, số lượng khả dụng bán, lượng đã giữ cho đơn và nhập/xuất kho theo mã SKU."
      />

      <AdminInventoryTable />
    </div>
  );
}
