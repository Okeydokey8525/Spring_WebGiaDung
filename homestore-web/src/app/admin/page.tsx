import type { Metadata } from 'next';
import { pageTitle } from '@/features/admin/goods/components/styles';
import { TodayBoard } from '@/features/admin/today/components/today-board';

export const metadata: Metadata = { title: 'Hôm nay' };

export default function AdminHomePage() {
  return (
    <>
      <h1 className={pageTitle}>Hôm nay</h1>
      <div className="mt-5">
        <TodayBoard />
      </div>
    </>
  );
}
