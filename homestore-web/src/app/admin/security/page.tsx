import type { Metadata } from 'next';
import { pageTitle } from '@/features/admin/goods/components/styles';
import { MfaSettings } from '@/features/admin/security/components/mfa-settings';

export const metadata: Metadata = { title: 'Xác thực hai lớp' };

export default function SecurityPage() {
  return (
    <>
      <h1 className={pageTitle}>Xác thực hai lớp</h1>
      <MfaSettings />
    </>
  );
}
