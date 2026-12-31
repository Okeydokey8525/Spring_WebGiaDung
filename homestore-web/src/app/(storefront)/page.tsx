import type { Metadata } from 'next';
import { pageInfo } from '@/lib/seo';
import { HOME_TITLE, HomeContent } from './_home-content';

export const metadata: Metadata = {
  ...pageInfo({
    title: HOME_TITLE,
    description:
      'Đồ bếp, chăn, tất, đồ dọn dẹp, bánh kẹo. Xem giá và đặt hàng ngay trên web.',
    path: '/',
  }),
  title: { absolute: HOME_TITLE },
};

export default function Home() {
  return <HomeContent />;
}
