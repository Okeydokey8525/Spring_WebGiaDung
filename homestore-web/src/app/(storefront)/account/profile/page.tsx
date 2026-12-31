import type { Metadata } from 'next';
import { CustomerProfileForm } from '@/features/account/components/customer-profile-form';

export const metadata: Metadata = {
  title: 'Thông tin tài khoản',
  description:
    'Quản lý thông tin hồ sơ cá nhân và bảo mật tài khoản tại Gia Dụng Trâm Ank.',
};

export default function AccountProfilePage() {
  return (
    <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)] sm:p-8">
      <div className="mb-8 space-y-1">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-brand)]">
          Cài đặt tài khoản
        </p>
        <h1 className="font-editorial text-2xl font-bold text-[var(--color-brand-hover)] sm:text-3xl">
          Hồ sơ Cá nhân & Bảo mật
        </h1>
      </div>

      <CustomerProfileForm />
    </div>
  );
}
