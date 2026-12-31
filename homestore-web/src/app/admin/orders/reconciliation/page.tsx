import type { Metadata } from 'next';
import Link from 'next/link';
import { focusRing, pageTitle } from '@/features/admin/goods/components/styles';
import { PaymentReconciliation } from '@/features/admin/orders/components/payment-reconciliation';

export const metadata: Metadata = { title: 'Đối soát tiền đơn' };

export default async function ReconciliationPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; awaitingCod?: string }>;
}) {
  const { q, awaitingCod } = await searchParams;
  return (
    <div className="space-y-5">
      <Link href="/admin/orders" className={`inline-flex min-h-11 items-center font-medium underline ${focusRing}`}>
        Danh sách đơn
      </Link>
      <header>
        <h1 className={pageTitle}>Đối soát tiền đơn</h1>
        <p className="mt-2 max-w-3xl text-[var(--color-muted)]">
          Đối chiếu tiền COD theo bảng kê của hãng giao và chuyển khoản theo sao kê ngân hàng.
          Nhập tổng tiền thực nhận của mỗi đơn trước khi trừ hoàn tiền.
        </p>
      </header>
      <PaymentReconciliation key={JSON.stringify([q, awaitingCod])}
        initialQuery={typeof q === 'string' ? q.slice(0, 32) : ''} initialAwaitingCod={awaitingCod === 'true'} />
    </div>
  );
}
