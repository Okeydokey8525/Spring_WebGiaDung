import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StaffEditor } from '@/features/admin/staff/components/staff-form';

export const metadata: Metadata = { title: 'Sửa tài khoản' };

export default async function EditStaffPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return <StaffEditor id={id} />;
}
