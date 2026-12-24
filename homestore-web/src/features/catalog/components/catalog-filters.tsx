import React from 'react';
import Link from 'next/link';
import {
  PRICE_RANGES,
  productsHref,
  type ProductFilter,
} from '../model/product-filter';
import type { PublicBrand } from '../model/public-product';
import { cn } from '@/lib/utils/cn';

export function FilterChip({
  href,
  isActive,
  children,
}: {
  href: string;
  isActive: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={isActive ? 'true' : undefined}
      className={cn(
        'inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-control)] px-3.5 font-medium focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2',
        isActive
          ? 'bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-hover)]'
          : 'bg-[var(--color-brand-soft)] hover:bg-[var(--color-sun)]'
      )}
    >
      {children}
    </Link>
  );
}

/** Bấm một lựa chọn là lọc ngay; bấm lại lần nữa thì bỏ chọn. */
export function CatalogFilters({
  filter,
  brands,
}: {
  filter: ProductFilter;
  brands: PublicBrand[];
}) {
  return (
    <div className="grid gap-5 lg:flex lg:flex-wrap lg:items-center lg:gap-x-6 lg:gap-y-3">
      <div
        role="group"
        aria-label="Giá"
        className="lg:flex lg:items-center lg:gap-3"
      >
        <p className="mb-2 font-bold lg:mb-0">Giá</p>
        <div className="flex flex-wrap gap-2">
          {PRICE_RANGES.map(({ key, label }) => {
            const isActive = filter.price === key;
            return (
              <FilterChip
                key={key}
                href={productsHref(filter, { price: isActive ? null : key })}
                isActive={isActive}
              >
                {label}
              </FilterChip>
            );
          })}
        </div>
      </div>

      {brands.length > 0 && (
        <div
          role="group"
          aria-label="Hãng"
          className="lg:flex lg:items-center lg:gap-3"
        >
          <p className="mb-2 font-bold lg:mb-0">Hãng</p>
          <div className="flex flex-wrap gap-2">
            {brands.map(({ id, slug, name }) => {
              const isActive = filter.brand === slug;
              return (
                <FilterChip
                  key={id}
                  href={productsHref(filter, { brand: isActive ? null : slug })}
                  isActive={isActive}
                >
                  {name}
                </FilterChip>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <FilterChip
          href={productsHref(filter, { sale: !filter.sale })}
          isActive={filter.sale}
        >
          Đang giảm giá
        </FilterChip>
        <FilterChip
          href={productsHref(filter, { inStock: !filter.inStock })}
          isActive={filter.inStock}
        >
          Chỉ món còn hàng
        </FilterChip>
      </div>
    </div>
  );
}
