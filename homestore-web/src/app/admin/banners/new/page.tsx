import type { Metadata } from 'next';
import { BannerEditor } from '@/features/admin/banners/components/banner-editor';

export const metadata: Metadata = { title: 'Đăng banner mới' };

export default function NewBannerPage() {
  return <BannerEditor />;
}
