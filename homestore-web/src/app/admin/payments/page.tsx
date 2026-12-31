import type { Metadata } from 'next';
import Link from 'next/link';
import { outlineButton, pageTitle } from '@/features/admin/goods/components/styles';

export const metadata: Metadata = { title: 'Thanh toán' };

export default function AdminPaymentsPage() {
  return (
    <section className="grid max-w-3xl gap-4">
      <h1 className={pageTitle}>Thanh toán</h1>
      <div className="flex flex-wrap gap-3">
        <Link href="/admin/shop#nhan-chuyen-khoan" className={outlineButton}>Tài khoản nhận tiền và mã QR</Link>
        <Link href="/admin/orders/reconciliation" className={outlineButton}>Đối soát tiền đơn</Link>
      </div>
    </section>
  );
}
