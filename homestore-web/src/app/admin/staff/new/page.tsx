import type { Metadata } from 'next';
import { StaffForm } from '@/features/admin/staff/components/staff-form';

export const metadata: Metadata = { title: 'Thêm tài khoản' };

export default function NewStaffPage() {
  return <StaffForm />;
}
