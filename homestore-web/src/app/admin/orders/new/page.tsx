import type { Metadata } from 'next';
import Link from 'next/link';
import { focusRing, pageTitle } from '@/features/admin/goods/components/styles';
import { ManualOrderForm } from '@/features/admin/orders/components/manual-order-form';

export const metadata: Metadata = { title: 'Tạo đơn ngoài website' };

export default function NewOrderPage() {
  return (
    <div className="space-y-5">
      <Link href="/admin/orders" className={'inline-flex min-h-11 items-center font-medium underline ' + focusRing}>
        Danh sách đơn
      </Link>
      <header>
        <h1 className={pageTitle}>Tạo đơn ngoài website</h1>
        <p className="mt-2 text-[var(--color-muted)]">
          Dùng cho đơn đã chốt với khách qua điện thoại hoặc Zalo. Lưu xong, đơn vào mục Chờ gửi.
        </p>
      </header>
      <ManualOrderForm />
    </div>
  );
}
