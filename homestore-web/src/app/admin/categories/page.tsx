import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminCategoriesTable } from '@/features/admin/taxonomy/components/admin-categories-table';

export const metadata: Metadata = {
  title: 'Quản lý Danh mục | Admin HomeStore',
};

export default function AdminCategoriesPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Sản phẩm"
        title="Quản lý Danh mục"
        description="Quản trị cấu trúc cây danh mục sản phẩm, danh mục cha - con và trạng thái hiển thị."
      />

      <AdminCategoriesTable />
    </div>
  );
}
