import React from 'react';
import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/layout/breadcrumb';
import { Container } from '@/components/ui';
import { CatalogBanner } from '@/features/catalog/components/catalog-banner';
import { CatalogEmptyState } from '@/features/catalog/components/catalog-empty-state';
import {
  CatalogFilters,
  FilterChip,
} from '@/features/catalog/components/catalog-filters';
import { CatalogGrid } from '@/features/catalog/components/catalog-grid';
import { FilterPanel } from '@/features/catalog/components/filter-panel';
import { LoadMore } from '@/features/catalog/components/load-more';
import { SortSelect } from '@/features/catalog/components/sort-select';
import {
  fetchPublicBrands,
  fetchPublicCategories,
  searchProducts,
} from '@/features/catalog/data/catalog-api';
import {
  categoryHref,
  DISCOUNTS_HREF,
  findCategoryPath,
  parseProductFilter,
  productsHref,
  type SearchParams,
} from '@/features/catalog/model/product-filter';
import { readingNote } from '@/features/catalog/model/search-reading';
import { fetchShopContact } from '@/features/shop/data/public-shop';
import { pageInfo } from '@/lib/seo';

const ALL_GOODS = 'Tất cả các món';
const REDUCED_GOODS = 'Đang giảm giá';

interface ProductsPageProps {
  searchParams: Promise<SearchParams>;
}

export async function generateMetadata({
  searchParams,
}: ProductsPageProps): Promise<Metadata> {
  const filter = parseProductFilter(await searchParams);
  // Mỗi câu khách gõ là một địa chỉ khác nhau, Google không cần lưu.
  if (filter.q) return { title: `Tìm “${filter.q}”`, robots: { index: false } };
  const category = findCategoryPath(
    await fetchPublicCategories(),
    filter.category
  ).at(-1);
  if (category)
    return pageInfo({
      title: category.name,
      path: categoryHref(category.slug),
    });
  return filter.sale
    ? pageInfo({ title: REDUCED_GOODS, path: DISCOUNTS_HREF })
    : pageInfo({ title: ALL_GOODS, path: '/products' });
}

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const filter = parseProductFilter(await searchParams);
  const [result, categories, brands, contact] = await Promise.all([
    searchProducts(filter),
    fetchPublicCategories(),
    fetchPublicBrands(),
    fetchShopContact(),
  ]);

  const path = findCategoryPath(categories, filter.category);
  const category = path.at(-1);
  const total = result?.total ?? 0;
  const note = total > 0 ? readingNote(result?.reading) : '';
  const narrowedBy = [
    filter.price,
    filter.brand,
    filter.inStock,
    filter.sale,
  ].filter(Boolean).length;
  const isSalePage = filter.sale && !filter.q && !category;
  const withoutNarrowing = productsHref(filter, {
    price: null,
    brand: null,
    inStock: false,
    sale: false,
  });

  // Đang ở danh mục con thì vẫn thấy các danh mục cạnh nó, để đổi qua lại mà không phải quay về.
  const group =
    category && !category.children?.length
      ? (path.at(-2) ?? category)
      : category;
  const chips = group ? (group.children ?? []) : categories;

  return (
    <Container className="pb-12 pt-1.5 lg:pb-16 lg:pt-4">
      <Breadcrumb
        links={[
          { href: '/', label: 'Trang chủ' },
          ...(filter.q || category || isSalePage
            ? [{ href: '/products', label: ALL_GOODS }]
            : []),
          ...path.slice(0, -1).map(({ slug, name }) => ({
            href: categoryHref(slug),
            label: name,
          })),
        ]}
      />

      {filter.q ? (
        <h1 className="mt-1 text-balance break-words font-editorial text-[34px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-[50px]">
          Tìm “{filter.q}”
        </h1>
      ) : (
        <CatalogBanner
          title={category?.name ?? (isSalePage ? REDUCED_GOODS : ALL_GOODS)}
          isSale={isSalePage}
          category={category}
          isSeasonal={Boolean(category) && path[0]?.id === categories[0]?.id}
        />
      )}

      {note && <p className="mt-2 max-w-[60ch] text-lg">{note}</p>}

      {!filter.q && chips.length > 1 && (
        <nav aria-label="Danh mục" className="mt-4">
          <ul className="flex flex-wrap gap-2">
            {group && (
              <li>
                <FilterChip
                  href={productsHref(filter, { category: group.slug })}
                  isActive={filter.category === group.slug}
                >
                  Tất cả
                </FilterChip>
              </li>
            )}
            {chips.map((chip) => (
              <li key={chip.id}>
                <FilterChip
                  href={productsHref(filter, { category: chip.slug })}
                  isActive={filter.category === chip.slug}
                >
                  {chip.name}
                  {/* Số này đếm mọi món, nên đang lọc thì không ghi. */}
                  {narrowedBy === 0 && (
                    <span className="text-[15px] opacity-75">
                      {chip.productCount}
                    </span>
                  )}
                </FilterChip>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {result && (
        <>
          <div className="mt-5 hidden border-t-2 border-[var(--color-brand-soft)] pt-5 lg:block">
            <CatalogFilters filter={filter} brands={brands} />
          </div>

          <div className="mb-5 mt-5 flex items-center justify-between gap-3">
            <p className="font-medium" role="status">
              {total} món
            </p>
            <div className="flex min-w-0 gap-2">
              <div className="lg:hidden">
                <FilterPanel activeCount={narrowedBy} total={total}>
                  <CatalogFilters filter={filter} brands={brands} />
                </FilterPanel>
              </div>
              <SortSelect filter={filter} />
            </div>
          </div>
        </>
      )}

      {!result ? (
        <div className="mt-5">
          <CatalogEmptyState
            title="Chưa tải được danh sách món"
            hint="Đợi một chút rồi tải lại. Nếu vẫn không được thì mạng hoặc máy chủ của shop đang trục trặc."
            action={{
              href: productsHref(filter, { page: filter.page }),
              label: 'Tải lại',
            }}
            contact={contact}
          />
        </div>
      ) : result.items.length > 0 ? (
        <>
          <CatalogGrid items={result.items} />
          <LoadMore
            href={productsHref(filter, { page: filter.page + 1 })}
            shown={result.items.length}
            total={total}
          />
        </>
      ) : isSalePage && narrowedBy === 1 ? (
        <CatalogEmptyState
          title="Hôm nay chưa có món nào giảm giá"
          hint="Khi shop có đợt giảm giá mới, các món sẽ hiện ở đây."
          action={{ href: '/products', label: 'Xem tất cả các món' }}
          contact={contact}
        />
      ) : narrowedBy > 0 ? (
        <CatalogEmptyState
          title="Không có món nào khớp bộ lọc"
          hint="Bỏ bớt lựa chọn giá, hãng hoặc còn hàng thì sẽ thấy nhiều món hơn."
          action={{ href: withoutNarrowing, label: 'Bỏ bộ lọc' }}
          contact={contact}
        />
      ) : (
        <CatalogEmptyState
          title={filter.q ? 'Chưa thấy món này' : 'Chỗ này chưa có món nào'}
          hint={
            filter.q
              ? 'Thử gõ ngắn hơn, ví dụ “chăn” hoặc “chảo dưới 200k”, hoặc xem hết hàng trong shop.'
              : 'Shop chưa đăng món nào ở đây. Mời bạn xem các món khác.'
          }
          action={{ href: '/products', label: 'Xem tất cả các món' }}
          contact={contact}
        />
      )}
    </Container>
  );
}
