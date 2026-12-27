import type { Metadata } from 'next';
import Link from 'next/link';
import {
  mainButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';
import { BrandList } from '@/features/admin/taxonomy/components/brand-list';

export const metadata: Metadata = { title: 'Hãng' };

export default function AdminBrandsPage() {
  return (
    <>
      <h1 className={pageTitle}>Hãng</h1>
      <Link
        href="/admin/brands/new"
        className={`${mainButton} mt-5 w-full sm:w-auto`}
      >
        Thêm hãng
      </Link>
      <BrandList />
    </>
  );
}
