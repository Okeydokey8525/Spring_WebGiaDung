import type { Metadata } from 'next';
import { AdminFeedback } from '@/features/feedback/admin-feedback';

export const metadata: Metadata = { title: 'Phản hồi khách hàng' };

export default async function AdminFeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ waiting?: string }>;
}) {
  const { waiting } = await searchParams;
  return <AdminFeedback waiting={waiting === '1'} />;
}
