import type { Metadata } from 'next';
import { WishlistView } from '@/features/wishlist/components/wishlist-view';

export const metadata: Metadata = {
  title: 'Sản phẩm yêu thích | HomeStore',
  description: 'Quản lý danh sách sản phẩm yêu thích đã lưu tại HomeStore.',
};

export default function AccountWishlistPage() {
  return (
    <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)] sm:p-8">
      <div className="mb-6 space-y-1">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-brand)]">
          Bộ sưu tập
        </p>
        <h1 className="font-editorial text-2xl font-bold text-[var(--color-brand-hover)] sm:text-3xl">
          Sản phẩm Yêu thích
        </h1>
      </div>

      <WishlistView />
    </div>
  );
}
