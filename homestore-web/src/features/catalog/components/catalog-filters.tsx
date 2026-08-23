import React from 'react';
import Link from 'next/link';
import type {
  CatalogCategoryKey,
  CatalogSortKey,
} from '../model/catalog-query';
import type { PublicCategoryTreeItem, PublicBrand } from '../model/public-product';
import { storeCategories } from '@/lib/config/store-categories';
import { cn } from '@/lib/utils/cn';

interface CatalogFiltersProps {
  currentCategory?: string;
  currentBrand?: string;
  currentSort?: CatalogSortKey;
  currentSearch?: string;
  categories?: PublicCategoryTreeItem[];
  brands?: PublicBrand[];
}

export function CatalogFilters({
  currentCategory = 'all',
  currentBrand = 'all',
  currentSort = 'featured',
  currentSearch = '',
  categories = [],
  brands = [],
}: CatalogFiltersProps) {
  const dynamicCategories =
    categories.length > 0
      ? [
          { key: 'all', label: 'Tất cả danh mục' },
          ...categories.map((c) => ({ key: c.slug, label: c.name })),
        ]
      : [
          { key: 'all', label: 'Tất cả danh mục' },
          ...storeCategories.map(({ key, label }) => ({ key, label })),
        ];

  const createUrl = (category: string, brand: string, sort: CatalogSortKey) => {
    const params = new URLSearchParams();

    if (currentSearch) params.set('q', currentSearch);
    if (category && category !== 'all') params.set('category', category);
    if (brand && brand !== 'all') params.set('brand', brand);
    if (sort !== 'featured') params.set('sort', sort);

    const query = params.toString();
    return query ? `/products?${query}` : '/products';
  };

  return (
    <div className="space-y-6">
      {/* Category Filter Card */}
      <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-subtle)] lg:p-5">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--color-primary)]">
            Danh mục
          </h2>
          <span className="text-xs text-[var(--color-muted)]">
            {dynamicCategories.length - 1} nhóm
          </span>
        </div>

        <nav
          aria-label="Bộ lọc danh mục"
          className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible"
        >
          {dynamicCategories.map((cat) => {
            const isActive = cat.key === currentCategory;

            return (
              <Link
                key={cat.key}
                href={createUrl(cat.key, currentBrand, currentSort)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius-control)] border px-4 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] lg:w-full lg:justify-between',
                  isActive
                    ? 'border-[var(--color-brand)] bg-[var(--color-brand)] font-semibold text-white'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] hover:border-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]'
                )}
              >
                <span>{cat.label}</span>
                <span className="hidden lg:inline" aria-hidden="true">
                  →
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Brand Filter Card */}
      {brands.length > 0 && (
        <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-subtle)] lg:p-5">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--color-primary)]">
              Thương hiệu
            </h2>
            <span className="text-xs text-[var(--color-muted)]">
              {brands.length} hãng
            </span>
          </div>

          <div className="flex flex-wrap gap-2 lg:flex-col">
            <Link
              href={createUrl(currentCategory, 'all', currentSort)}
              className={cn(
                'inline-flex min-h-9 items-center rounded-[var(--radius-control)] border px-3 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] lg:w-full lg:justify-between',
                currentBrand === 'all'
                  ? 'border-[var(--color-brand-hover)] bg-[var(--color-brand-soft)] font-bold text-[var(--color-brand-hover)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] hover:border-[var(--color-brand)]'
              )}
            >
              <span>Tất cả thương hiệu</span>
            </Link>

            {brands.map((b) => {
              const isActive = b.slug === currentBrand;

              return (
                <Link
                  key={b.id}
                  href={createUrl(currentCategory, b.slug, currentSort)}
                  className={cn(
                    'inline-flex min-h-9 items-center rounded-[var(--radius-control)] border px-3 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] lg:w-full lg:justify-between',
                    isActive
                      ? 'border-[var(--color-brand-hover)] bg-[var(--color-brand-soft)] font-bold text-[var(--color-brand-hover)] ring-1 ring-[var(--color-brand-hover)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] hover:border-[var(--color-brand)]'
                  )}
                >
                  <span>{b.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
