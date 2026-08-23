import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminBrandsTable } from '@/features/admin/taxonomy/components/admin-brands-table';

export const metadata: Metadata = {
  title: 'Quản lý Thương hiệu | Admin HomeStore',
};

export default function AdminBrandsPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Sản phẩm"
        title="Quản lý Thương hiệu"
        description="Quản trị danh sách thương hiệu, nhà sản xuất phân phối đồ gia dụng trên hệ thống HomeStore."
      />

      <AdminBrandsTable />
    </div>
  );
}
