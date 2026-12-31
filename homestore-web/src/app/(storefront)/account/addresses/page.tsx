import type { Metadata } from 'next';
import { CustomerAddressManager } from '@/features/account/components/customer-address-manager';

export const metadata: Metadata = {
  title: 'Sổ địa chỉ nhận hàng',
  description:
    'Quản lý danh sách địa chỉ nhận hàng của bạn tại Gia Dụng Trâm Ank.',
};

export default function AccountAddressesPage() {
  return (
    <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)] sm:p-8">
      <div className="mb-6 space-y-1">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-brand)]">
          Quản lý tài khoản
        </p>
        <h1 className="font-editorial text-2xl font-bold text-[var(--color-brand-hover)] sm:text-3xl">
          Sổ địa chỉ nhận hàng
        </h1>
      </div>

      <CustomerAddressManager />
    </div>
  );
}
