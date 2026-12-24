import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BannerEditor } from '@/features/admin/banners/components/banner-editor';

export const metadata: Metadata = { title: 'Sửa banner' };

export default async function EditBannerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return <BannerEditor key={id} id={id} />;
}
