import type { Metadata } from 'next';
import { ChangeList } from '@/features/admin/changes/components/change-list';
import { pageTitle } from '@/features/admin/goods/components/styles';

export const metadata: Metadata = { title: 'Nhật ký' };

export default function AdminChangesPage() {
  return (
    <>
      <h1 className={pageTitle}>Nhật ký</h1>
      <p className="mt-2 max-w-2xl text-[17px]">
        Ai đã sửa giá, sửa số lượng, hủy đơn và đổi đợt giảm giá.
      </p>
      <ChangeList />
    </>
  );
}
