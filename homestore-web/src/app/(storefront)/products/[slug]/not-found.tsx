import React from 'react';
import { Container } from '@/components/ui';
import { CatalogEmptyState } from '@/features/catalog/components/catalog-empty-state';
import { fetchShopContact } from '@/features/shop/data/public-shop';

export default async function ProductNotFound() {
  return (
    <Container className="py-8 lg:py-14">
      <CatalogEmptyState
        headingLevel="h1"
        title="Shop không còn bán món này"
        hint="Món đã được gỡ khỏi web hoặc đường dẫn bị sai. Mời bạn xem các món đang có."
        action={{ href: '/products', label: 'Xem tất cả các món' }}
        contact={await fetchShopContact()}
      />
    </Container>
  );
}
