import type { Metadata } from 'next';
import { pageTitle } from '@/features/admin/goods/components/styles';
import { ShopEditor } from '@/features/admin/shop/components/shop-editor';

export const metadata: Metadata = { title: 'Thông tin shop' };

export default function AdminShopPage() {
  return (
    <>
      <h1 className={pageTitle}>Thông tin shop</h1>
      <div className="mt-5">
        <ShopEditor />
      </div>
    </>
  );
}
