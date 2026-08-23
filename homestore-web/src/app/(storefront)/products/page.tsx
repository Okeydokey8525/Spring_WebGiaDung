import React from 'react';
import type { Metadata } from 'next';
import { Container, Section } from '@/components/ui';
import {
  fetchPublicProducts,
  fetchPublicCategories,
  fetchPublicBrands,
} from '@/features/catalog/data/catalog-api';
import { getFilteredCatalogItems } from '@/features/catalog/data/catalog-source';
import { CatalogHeader } from '@/features/catalog/components/catalog-header';
import { CatalogFilters } from '@/features/catalog/components/catalog-filters';
import { CatalogSearch } from '@/features/catalog/components/catalog-search';
import { CatalogToolbar } from '@/features/catalog/components/catalog-toolbar';
import { CatalogGrid } from '@/features/catalog/components/catalog-grid';
import { CatalogEmptyState } from '@/features/catalog/components/catalog-empty-state';
import {
  parseCatalogCategory,
  parseCatalogSearch,
  parseCatalogSort,
} from '@/features/catalog/model/catalog-query';
import type { ProductCardItem } from '@/features/catalog/components/product-card';

export const metadata: Metadata = {
  title: 'Sản phẩm | HomeStore',
  description:
    'Khám phá đồ dùng gia đình và tiện ích đời sống theo danh mục tại HomeStore.',
};

interface ProductsPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const resolvedSearchParams = await searchParams;
  const search = parseCatalogSearch(resolvedSearchParams.q);
  const category = parseCatalogCategory(resolvedSearchParams.category);
  const brand = typeof resolvedSearchParams.brand === 'string' ? resolvedSearchParams.brand : 'all';
  const sort = parseCatalogSort(resolvedSearchParams.sort);

  // Fetch live products, categories, and brands from backend in parallel
  const [liveProductPage, categories, brands] = await Promise.all([
    fetchPublicProducts({ page: 0, size: 100 }),
    fetchPublicCategories(),
    fetchPublicBrands(),
  ]);

  let items: readonly ProductCardItem[] = [];

  if (liveProductPage.items.length > 0) {
    let liveItems = liveProductPage.items;

    if (category !== 'all') {
      liveItems = liveItems.filter(
        (item) =>
          item.category?.slug === category ||
          item.category?.name.toLowerCase().includes(category.toLowerCase())
      );
    }

    if (brand !== 'all') {
      liveItems = liveItems.filter(
        (item) =>
          item.brand?.slug === brand ||
          item.brand?.name.toLowerCase().includes(brand.toLowerCase())
      );
    }

    if (search) {
      const lowerSearch = search.toLowerCase();
      liveItems = liveItems.filter(
        (item) =>
          item.name.toLowerCase().includes(lowerSearch) ||
          item.category?.name.toLowerCase().includes(lowerSearch) ||
          (item.brand && item.brand.name.toLowerCase().includes(lowerSearch)) ||
          (item.shortDescription &&
            item.shortDescription.toLowerCase().includes(lowerSearch))
      );
    }

    if (sort === 'name-asc') {
      liveItems = [...liveItems].sort((a, b) =>
        a.name.localeCompare(b.name, 'vi')
      );
    } else if (sort === 'name-desc') {
      liveItems = [...liveItems].sort((a, b) =>
        b.name.localeCompare(a.name, 'vi')
      );
    }

    items = liveItems;
  } else {
    // Fallback seamlessly to catalog fixtures if backend returns 0 items or is offline
    items = getFilteredCatalogItems(category, sort, search);
  }

  const resultCount = items.length;

  return (
    <div className="flex min-h-screen w-full flex-col">
      <CatalogHeader />

      <Section className="flex-grow bg-[var(--color-canvas)] py-8 lg:py-12">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10 xl:gap-12">
            <aside
              id="catalog-categories"
              className="scroll-mt-28 lg:sticky lg:top-24 lg:self-start"
              aria-label="Danh mục và thương hiệu"
            >
              <CatalogFilters
                currentCategory={category}
                currentBrand={brand}
                currentSort={sort}
                currentSearch={search}
                categories={categories}
                brands={brands}
              />
            </aside>

            <div className="min-w-0">
              <CatalogSearch
                currentSearch={search}
                currentCategory={category}
                currentSort={sort}
              />

              <CatalogToolbar
                resultCount={resultCount}
                currentCategory={category}
                currentSort={sort}
                currentSearch={search}
              />

              {items.length > 0 ? (
                <CatalogGrid items={items} />
              ) : (
                <CatalogEmptyState
                  currentSearch={search}
                  currentCategory={category}
                  currentSort={sort}
                />
              )}
            </div>
          </div>
        </Container>
      </Section>
    </div>
  );
}
