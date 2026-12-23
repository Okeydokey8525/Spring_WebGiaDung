import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GoodsEdit } from '@/features/admin/goods/components/goods-edit';

export const metadata: Metadata = { title: 'Sửa món' };

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return <GoodsEdit key={id} id={id} />;
}
