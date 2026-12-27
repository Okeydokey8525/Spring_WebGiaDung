import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BrandEditor } from '@/features/admin/taxonomy/components/brand-form';

export const metadata: Metadata = { title: 'Sửa hãng' };

export default async function EditBrandPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return <BrandEditor id={id} />;
}
