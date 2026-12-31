import type { Metadata } from 'next';
import { Container } from '@/components/ui';
import { WishlistView } from '@/features/wishlist/components/wishlist-view';

export const metadata: Metadata = {
  title: 'Món đã lưu',
  robots: { index: false, follow: false },
};

export default function WishlistPage() {
  return (
    <Container className="py-6 sm:py-10">
      <h1 className="font-editorial text-3xl font-bold text-[var(--color-brand-hover)]">Món đã lưu</h1>
      <p className="mb-5 mt-1">Danh sách này được lưu trên trình duyệt anh chị đang dùng.</p>
      <WishlistView />
    </Container>
  );
}
