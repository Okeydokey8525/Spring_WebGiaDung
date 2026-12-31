import React from 'react';
import Link from 'next/link';
import {
  PRICE_RANGES,
  productsHref,
  type ProductFilter,
} from '../model/product-filter';
import type {
  PublicBrand,
  PublicCategoryTreeItem,
  PublicFacetValue,
} from '../model/public-product';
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
  categories,
  facets,
}: {
  filter: ProductFilter;
  brands: PublicBrand[];
  categories: PublicCategoryTreeItem[];
  facets: PublicFacetValue[];
}) {
  const query = productsHref(filter, {
    price: null,
    minPrice: null,
    maxPrice: null,
  }).split('?')[1];
  const filterFields = new URLSearchParams(query);
  const groups = Map.groupBy(facets, ({ attributeId }) => attributeId);

  return (
    <div className="grid gap-5">
      {categories.length > 0 && (
        <details className="border-b border-[var(--color-border)] pb-3">
          <summary className="min-h-11 cursor-pointer pt-2 font-bold">
            Danh mục
          </summary>
          <ul className="grid gap-1">
            {categories.map((category) => (
              <li key={category.id}>
                <FilterChip
                  href={productsHref(filter, {
                    category:
                      filter.category === category.slug ? null : category.slug,
                    attributes: [],
                  })}
                  isActive={filter.category === category.slug}
                >
                  {category.name}
                </FilterChip>
              </li>
            ))}
          </ul>
        </details>
      )}
      <div role="group" aria-label="Giá">
        <p className="mb-2 font-bold">Khoảng giá</p>
        <div className="flex flex-wrap gap-2">
          {PRICE_RANGES.map(({ key, label }) => {
            const isActive = filter.price === key;
            return (
              <FilterChip
                key={key}
                href={productsHref(filter, {
                  price: isActive ? null : key,
                  minPrice: null,
                  maxPrice: null,
                })}
                isActive={isActive}
              >
                {label}
              </FilterChip>
            );
          })}
        </div>
        <form action="/products" className="mt-3 grid grid-cols-2 gap-2">
          {[...filterFields].map(([name, value]) => (
            <input key={`${name}=${value}`} type="hidden" name={name} value={value} />
          ))}
          {(
            [
              { name: 'min', label: 'Từ', amount: filter.minPrice },
              { name: 'max', label: 'Đến', amount: filter.maxPrice },
            ] as const
          ).map(({ name, label, amount }) => (
            <label key={name} className="min-w-0 text-sm">
              {label} (đ)
              <input
                key={amount}
                type="number"
                name={name}
                min={0}
                max={999999999999}
                defaultValue={amount ?? ''}
                className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-2 text-base"
              />
            </label>
          ))}
          <button
            type="submit"
            className="col-span-2 min-h-11 rounded-lg border border-[var(--color-brand)] font-semibold text-[var(--color-brand)]"
          >
            Áp dụng giá
          </button>
        </form>
      </div>

      {brands.length > 0 && (
        <div role="group" aria-label="Hãng">
          <p className="mb-2 font-bold">Hãng</p>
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

      {[...groups].map(([id, choices]) => (
        <details
          key={id}
          open={choices.some(({ valueId }) => filter.attributes.includes(valueId)) || undefined}
          className="border-t border-[var(--color-border)] pt-2"
        >
          <summary className="min-h-11 cursor-pointer pt-2 font-bold">
            {choices[0].attributeName}
          </summary>
          <div className="flex flex-wrap gap-2 pb-2">
            {choices.map(({ valueId, value, count }) => {
              const isActive = filter.attributes.includes(valueId);
              const attributes = isActive
                ? filter.attributes.filter((item) => item !== valueId)
                : [...filter.attributes, valueId];
              return !isActive && filter.attributes.length >= 24 ? null : (
                <FilterChip
                  key={valueId}
                  href={productsHref(filter, { attributes: attributes.sort((a, b) => a - b) })}
                  isActive={isActive}
                >
                  {value} <span className="text-sm opacity-75">({count})</span>
                </FilterChip>
              );
            })}
          </div>
        </details>
      ))}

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
