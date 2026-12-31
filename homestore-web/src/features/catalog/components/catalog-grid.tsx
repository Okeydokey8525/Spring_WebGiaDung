import React from 'react';
import type { PublicProductSummary } from '../model/public-product';
import { GoodsCard } from './goods-card';

export function CatalogGrid({
  items,
  headingLevel,
  fromSearch,
}: {
  items: readonly PublicProductSummary[];
  headingLevel?: 'h2' | 'h3';
  fromSearch?: boolean;
}) {
  return (
    <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-4 lg:gap-4">
      {items.map((item, index) => (
        <li key={item.id}>
          <GoodsCard
            product={item}
            position={index}
            headingLevel={headingLevel}
            fromSearch={fromSearch}
          />
        </li>
      ))}
    </ul>
  );
}
