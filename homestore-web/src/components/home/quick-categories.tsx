import React from 'react';
import Link from 'next/link';
import {
  categoryHref,
  quickCategories,
} from '@/features/catalog/model/home-groups';
import type { PublicCategoryTreeItem } from '@/features/catalog/model/public-product';
import { cn } from '@/lib/utils/cn';
import { CategoryPicture } from './category-picture';

/** Các ô loại đồ sau banner: hai dòng, trên điện thoại thì vuốt ngang cả hai dòng. */
export function QuickCategories({
  categories,
}: {
  categories: PublicCategoryTreeItem[];
}) {
  const shown = quickCategories(categories);
  if (shown.length < 4) return null;
  const hasTwoRows = shown.length > 8;

  return (
    <nav aria-label="Loại đồ">
      <ul
        style={
          {
            '--cot': hasTwoRows ? shown.length / 2 : 8,
          } as React.CSSProperties
        }
        className={cn(
          'grid gap-x-2.5 gap-y-4 lg:grid-cols-[repeat(var(--cot),minmax(0,1fr))] lg:gap-x-4 lg:gap-y-6',
          hasTwoRows
            ? '-mx-4 snap-x scroll-px-4 auto-cols-[21%] grid-flow-col grid-rows-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:auto-cols-[14%] lg:mx-0 lg:grid-flow-row lg:grid-rows-none lg:overflow-visible lg:p-0'
            : 'grid-cols-4'
        )}
      >
        {shown.map((category) => (
          <li key={category.id} className="snap-start">
            <Link
              href={categoryHref(category.slug)}
              className="group block rounded-[var(--radius-surface)] text-center focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2"
            >
              <CategoryPicture
                category={category}
                className="relative aspect-square rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)]"
              />
              <span className="mt-1.5 block text-balance text-[15px] font-semibold leading-tight group-hover:underline lg:text-[17px]">
                {category.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
