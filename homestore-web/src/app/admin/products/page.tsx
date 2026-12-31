import type { Metadata } from 'next';
import Link from 'next/link';
import { GoodsList } from '@/features/admin/goods/components/goods-list';
import {
  mainButton,
  outlineButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';
import type { GoodsTab } from '@/features/admin/goods/data/goods-api';

export const metadata: Metadata = { title: 'Hàng hóa' };

const TABS: readonly GoodsTab[] = ['all', 'selling', 'low', 'out', 'hidden'];

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tab, q } = await searchParams;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={pageTitle}>Hàng hóa</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/products/google" className={outlineButton}>Dữ liệu Google</Link>
          <Link href="/admin/products/warehouse" className={outlineButton}>Kho theo SKU</Link>
          <Link href="/admin/products/import" className={outlineButton}>Nhập hàng loạt</Link>
          <Link href="/admin/products/new" className={mainButton}>Đăng món mới</Link>
        </div>
      </div>
      <GoodsList
        tab={TABS.find((name) => name === tab) ?? 'all'}
        query={typeof q === 'string' ? q : ''}
      />
    </>
  );
}
