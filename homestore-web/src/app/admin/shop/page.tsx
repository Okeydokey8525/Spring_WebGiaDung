import type { Metadata } from 'next';
import Link from 'next/link';
import { outlineButton, pageTitle } from '@/features/admin/goods/components/styles';
import { ShopEditor } from '@/features/admin/shop/components/shop-editor';

export const metadata: Metadata = { title: 'Thông tin shop' };

export default function AdminShopPage() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className={pageTitle}>Thông tin shop</h1>
        <Link href="/admin/shop/policies" className={outlineButton}>Chính sách giao hàng và đổi trả</Link>
      </div>
      <div className="mt-5">
        <ShopEditor />
      </div>
    </>
  );
}
