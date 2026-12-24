import type { Metadata } from 'next';
import Link from 'next/link';
import {
  mainButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';
import { PromotionList } from '@/features/admin/promotions/components/promotion-list';

export const metadata: Metadata = { title: 'Giảm giá' };

export default function AdminPromotionsPage() {
  return (
    <>
      <h1 className={pageTitle}>Giảm giá</h1>
      <Link
        href="/admin/promotions/new"
        className={`${mainButton} mt-5 w-full sm:w-auto`}
      >
        Tạo đợt giảm giá
      </Link>
      <PromotionList />
    </>
  );
}
