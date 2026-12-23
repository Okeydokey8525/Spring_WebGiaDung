'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  SORT_OPTIONS,
  productsHref,
  type ProductFilter,
} from '../model/product-filter';

export function SortSelect({ filter }: { filter: ProductFilter }) {
  const router = useRouter();

  return (
    <label className="flex min-w-0 items-center gap-2.5">
      <span className="sr-only shrink-0 font-bold lg:not-sr-only">
        Xếp theo
      </span>
      <select
        value={filter.sort}
        onChange={(event) => {
          const sort = SORT_OPTIONS.find(
            ({ key }) => key === event.target.value
          )?.key;
          router.push(productsHref(filter, { sort }), { scroll: false });
        }}
        className="h-12 min-w-0 rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] bg-white pl-3 pr-2 text-base font-bold text-[var(--color-brand)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]"
      >
        {SORT_OPTIONS.map(({ key, label }) => (
          <option key={key} value={key}>
            {key === 'default' && filter.q ? 'Khớp nhất' : label}
          </option>
        ))}
      </select>
    </label>
  );
}
