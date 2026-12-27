import type { Metadata } from 'next';
import Link from 'next/link';
import {
  outlineButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';
import { HomeEditor } from '@/features/admin/home/components/home-editor';

export const metadata: Metadata = { title: 'Trang chủ' };

export default function AdminHomepagePage() {
  return (
    <>
      <h1 className={pageTitle}>Trang chủ</h1>
      <Link
        href="/"
        target="_blank"
        className={`${outlineButton} mb-8 mt-4 w-full sm:w-auto`}
      >
        Mở trang chủ khách đang thấy
      </Link>
      <HomeEditor />
    </>
  );
}
