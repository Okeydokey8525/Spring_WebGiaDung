import type { Metadata } from 'next';
import { OwnPassword } from '@/components/admin/own-password';
import { pageTitle } from '@/features/admin/goods/components/styles';

export const metadata: Metadata = { title: 'Đổi mật khẩu' };

export default function AdminPasswordPage() {
  return (
    <>
      <h1 className={pageTitle}>Đổi mật khẩu</h1>
      <OwnPassword />
    </>
  );
}
