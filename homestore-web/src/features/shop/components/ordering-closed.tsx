import React from 'react';
import { CatalogEmptyState } from '@/features/catalog/components/catalog-empty-state';
import { hasContact, type ShopContact } from '@/lib/config/shop';

/** Thay cho giỏ hàng và trang đặt hàng khi shop không nhận đơn trên web. */
export function OrderingClosed({ contact }: { contact: ShopContact }) {
  return (
    <CatalogEmptyState
      headingLevel="h1"
      title="Shop chưa nhận đơn trên web"
      hint={
        hasContact(contact)
          ? 'Xem món ưng ý rồi gọi hoặc nhắn shop, shop báo giá ship và gửi hàng cho bạn.'
          : 'Mời bạn xem hàng trước. Khi nào nhận đơn, nút mua sẽ hiện ở từng món.'
      }
      action={{ href: '/products', label: 'Xem tất cả các món' }}
      contact={contact}
    />
  );
}
