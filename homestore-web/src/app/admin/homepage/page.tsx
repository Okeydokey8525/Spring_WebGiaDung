import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminHomepageSectionsManager } from '@/features/admin/banners/components/admin-homepage-sections-manager';

export const metadata: Metadata = {
  title: 'Cấu hình Trang chủ | Admin HomeStore',
};

export default function AdminHomepagePage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Nội dung"
        title="Cấu hình Trang chủ"
        description="Quản lý thứ tự và bật/tắt các khối nội dung hiển thị trên trang chủ của HomeStore."
        action={
          <Link
            href="/"
            target="_blank"
            className="inline-flex min-h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
          >
            Xem Storefront ↗
          </Link>
        }
      />

      <AdminHomepageSectionsManager />
    </div>
  );
}
