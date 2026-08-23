import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminStoreSettingsForm } from '@/features/admin/settings/components/admin-store-settings-form';

export const metadata: Metadata = {
  title: 'Cài đặt Cửa hàng | Admin HomeStore',
};

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Hệ thống"
        title="Cài đặt Cửa hàng"
        description="Quản lý toàn diện thông tin thương hiệu, liên hệ chăm sóc khách hàng, địa chỉ showroom và chính sách vận chuyển."
      />

      <AdminStoreSettingsForm />
    </div>
  );
}
