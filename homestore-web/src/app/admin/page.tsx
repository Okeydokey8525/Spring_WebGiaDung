import type { Metadata } from 'next';
import Link from 'next/link';
import {
  focusRing,
  mainButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';
import { TodayBoard } from '@/features/admin/goods/components/today-board';

export const metadata: Metadata = { title: 'Hôm nay' };

export default function AdminHomePage() {
  return (
    <>
      <h1 className={pageTitle}>Hôm nay</h1>
      <div className="mt-5">
        <TodayBoard />
      </div>
      <Link
        href="/admin/products/new"
        className={`${mainButton} mt-3 w-full sm:w-auto`}
      >
        Đăng món mới
      </Link>
      <p className="mt-3">
        <Link
          href="/admin/sales"
          className={`inline-flex min-h-11 items-center rounded-[var(--radius-control)] text-[17px] font-medium text-[var(--color-brand)] underline ${focusRing}`}
        >
          Xem bán được bao nhiêu
        </Link>
      </p>
    </>
  );
}
