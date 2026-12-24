import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleList } from '@/features/admin/articles/components/article-list';
import {
  mainButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';

export const metadata: Metadata = { title: 'Tin tức' };

export default function AdminArticlesPage() {
  return (
    <>
      <h1 className={pageTitle}>Tin tức</h1>
      <Link
        href="/admin/articles/new"
        className={`${mainButton} mt-5 w-full sm:w-auto`}
      >
        Viết bài mới
      </Link>
      <ArticleList />
    </>
  );
}
