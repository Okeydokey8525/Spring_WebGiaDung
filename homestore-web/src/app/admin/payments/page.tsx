import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminPaymentsManager } from '@/features/admin/payments/components/admin-payments-manager';

export const metadata: Metadata = {
  title: 'Quản lý Thanh toán | Admin HomeStore',
};

export default function AdminPaymentsPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Thương mại"
        title="Quản lý Phương thức & Giao dịch Thanh toán"
        description="Cấu hình tài khoản ngân hàng nhận tiền, hạn mức COD và đối soát giao dịch thanh toán đơn hàng thực tế."
      />

      <AdminPaymentsManager />
    </div>
  );
}
