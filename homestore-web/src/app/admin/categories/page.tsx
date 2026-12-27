import type { Metadata } from 'next';
import Link from 'next/link';
import {
  mainButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';
import { CategoryList } from '@/features/admin/taxonomy/components/category-list';

export const metadata: Metadata = { title: 'Danh mục' };

export default function AdminCategoriesPage() {
  return (
    <>
      <h1 className={pageTitle}>Danh mục</h1>
      <Link
        href="/admin/categories/new"
        className={`${mainButton} mt-5 w-full sm:w-auto`}
      >
        Thêm danh mục
      </Link>
      <CategoryList />
    </>
  );
}
