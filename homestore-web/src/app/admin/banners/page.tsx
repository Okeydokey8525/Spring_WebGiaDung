import type { Metadata } from 'next';
import Link from 'next/link';
import { BannerList } from '@/features/admin/banners/components/banner-list';
import {
  mainButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';

export const metadata: Metadata = { title: 'Banner' };

export default function AdminBannersPage() {
  return (
    <>
      <h1 className={pageTitle}>Banner</h1>
      <Link
        href="/admin/banners/new"
        className={`${mainButton} mt-5 w-full sm:w-auto`}
      >
        Đăng banner mới
      </Link>
      <BannerList />
    </>
  );
}
