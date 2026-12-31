import type { Metadata } from 'next';
import Link from 'next/link';
import { outlineButton, pageTitle } from '@/features/admin/goods/components/styles';
import { PolicyEditor } from '@/features/admin/shop/components/policy-editor';

export const metadata: Metadata = { title: 'Chính sách cửa hàng' };

export default function AdminPoliciesPage() {
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className={pageTitle}>Chính sách cửa hàng</h1>
        <Link href="/admin/shop" className={outlineButton}>Thông tin shop</Link>
      </div>
      <PolicyEditor />
    </>
  );
}
