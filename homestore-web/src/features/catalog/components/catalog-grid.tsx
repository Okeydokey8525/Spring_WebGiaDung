import React from 'react';
import type { PublicProductSummary } from '../model/public-product';
import { GoodsCard } from './goods-card';

export function CatalogGrid({
  items,
  headingLevel,
}: {
  items: readonly PublicProductSummary[];
  headingLevel?: 'h2' | 'h3';
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-2.5 gap-y-7 md:grid-cols-4 lg:gap-x-4 lg:gap-y-9">
      {items.map((item, index) => (
        <li key={item.id}>
          <GoodsCard
            product={item}
            position={index}
            headingLevel={headingLevel}
          />
        </li>
      ))}
    </ul>
  );
}
