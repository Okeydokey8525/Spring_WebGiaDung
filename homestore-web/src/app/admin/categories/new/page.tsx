import type { Metadata } from 'next';
import { CategoryEditor } from '@/features/admin/taxonomy/components/category-form';

export const metadata: Metadata = { title: 'Thêm danh mục' };

/** `?trong=<id>`: thêm nhóm con vào nhóm lớn đó. */
export default async function NewCategoryPage({
  searchParams,
}: {
  searchParams: Promise<{ trong?: string | string[] }>;
}) {
  const parentId = Number((await searchParams).trong) || undefined;
  return <CategoryEditor key={parentId} parentId={parentId} />;
}
