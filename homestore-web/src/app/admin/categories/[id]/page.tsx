import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CategoryEditor } from '@/features/admin/taxonomy/components/category-form';

export const metadata: Metadata = { title: 'Sửa danh mục' };

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return <CategoryEditor id={id} />;
}
