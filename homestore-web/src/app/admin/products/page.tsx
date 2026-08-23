import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminProductsTable } from '@/features/admin/products/components/admin-products-table';

export const metadata: Metadata = {
  title: 'Quản lý Sản phẩm | Admin HomeStore',
};

export default function AdminProductsPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Sản phẩm"
        title="Quản lý Sản phẩm"
        description="Quản lý danh mục sản phẩm, biến thể, bảng giá, tồn kho và hình ảnh."
        action={
          <Link
            href="/admin/products/new"
            className="inline-flex min-h-10 items-center rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            + Tạo sản phẩm mới
          </Link>
        }
      />

      <AdminProductsTable />
    </div>
  );
}
