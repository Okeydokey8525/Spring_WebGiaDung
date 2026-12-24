import type { Metadata } from 'next';
import { BackToArticles } from '@/features/admin/articles/components/article-editor';
import { ArticleForm } from '@/features/admin/articles/components/article-form';
import { pageTitle } from '@/features/admin/goods/components/styles';

export const metadata: Metadata = { title: 'Viết bài mới' };

export default function NewArticlePage() {
  return (
    <>
      <BackToArticles />
      <h1 className={pageTitle}>Viết bài mới</h1>
      <div className="mt-5">
        <ArticleForm />
      </div>
    </>
  );
}
