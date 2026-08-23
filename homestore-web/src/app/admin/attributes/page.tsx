import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminAttributesTable } from '@/features/admin/attributes/components/admin-attributes-table';

export const metadata: Metadata = {
  title: 'Quản lý Thuộc tính | Admin HomeStore',
};

export default function AdminAttributesPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Sản phẩm"
        title="Quản lý Thuộc tính"
        description="Quản trị các nhóm thuộc tính sản phẩm (Màu sắc, Dung tích, Công suất, Kích thước) và các giá trị tương ứng để tạo biến thể."
      />

      <AdminAttributesTable />
    </div>
  );
}
