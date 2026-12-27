import type { Metadata } from 'next';
import Link from 'next/link';
import {
  mainButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';
import { StaffList } from '@/features/admin/staff/components/staff-list';

export const metadata: Metadata = { title: 'Tài khoản' };

export default function AdminStaffPage() {
  return (
    <>
      <h1 className={pageTitle}>Tài khoản</h1>
      <p className="mt-2 max-w-2xl text-[17px]">
        Ai làm cho shop thì cho người đó một tài khoản riêng, chỉ mở phần việc
        của họ.
      </p>
      <Link
        href="/admin/staff/new"
        className={`${mainButton} mt-5 w-full sm:w-auto`}
      >
        Thêm tài khoản
      </Link>
      <StaffList />
    </>
  );
}
