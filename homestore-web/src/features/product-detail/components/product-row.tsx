import React from 'react';
import { CatalogGrid } from '@/features/catalog/components/catalog-grid';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';

/** Một hàng tối đa 4 món có tiêu đề; không có món nào thì ẩn. */
export function ProductRow({
  title,
  products,
}: {
  title: string;
  products: PublicProductSummary[];
}) {
  if (products.length === 0) return null;

  return (
    <section className="mt-12 lg:mt-16">
      <h2 className="mb-4 text-balance font-editorial text-[29px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-4xl">
        {title}
      </h2>
      <CatalogGrid items={products} headingLevel="h3" />
    </section>
  );
}
