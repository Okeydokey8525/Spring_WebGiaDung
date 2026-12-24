import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PromotionEditor } from '@/features/admin/promotions/components/promotion-editor';

export const metadata: Metadata = { title: 'Sửa đợt giảm giá' };

export default async function EditPromotionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return <PromotionEditor key={id} id={id} />;
}
