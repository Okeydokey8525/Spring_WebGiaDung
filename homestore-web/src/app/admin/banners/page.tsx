import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminBannersTable } from '@/features/admin/banners/components/admin-banners-table';

export const metadata: Metadata = {
  title: 'Quản lý Banner | Admin HomeStore',
};

export default function AdminBannersPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Nội dung"
        title="Quản lý Banner Quảng cáo"
        description="Quản trị các banner khuyến mãi, slider trang chủ, thanh thông báo và vị trí hiển thị trên Storefront."
      />

      <AdminBannersTable />
    </div>
  );
}
