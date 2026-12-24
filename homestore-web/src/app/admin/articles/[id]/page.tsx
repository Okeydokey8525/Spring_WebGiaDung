import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleEditor } from '@/features/admin/articles/components/article-editor';

export const metadata: Metadata = { title: 'Sửa bài' };

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return <ArticleEditor key={id} id={id} />;
}
