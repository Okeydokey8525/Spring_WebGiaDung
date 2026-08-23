import type { Metadata } from 'next';
import { CustomerOrdersView } from '@/features/account/components/customer-orders-view';

export const metadata: Metadata = {
  title: 'Lịch sử Đơn hàng | HomeStore',
  description: 'Theo dõi tiến trình và trạng thái các đơn hàng của bạn tại HomeStore.',
};

export default function AccountOrdersPage() {
  return (
    <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)] sm:p-8">
      <div className="mb-6 space-y-1">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-brand)]">
          Quản lý tài khoản
        </p>
        <h1 className="font-editorial text-2xl font-bold text-[var(--color-brand-hover)] sm:text-3xl">
          Lịch sử Đơn hàng
        </h1>
      </div>

      <CustomerOrdersView />
    </div>
  );
}
