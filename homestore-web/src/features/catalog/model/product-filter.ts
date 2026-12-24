import type { PublicCategoryTreeItem } from './public-product';

export const PRODUCTS_PER_PAGE = 12;
const MAX_PAGE = 50;

export const PRICE_RANGES = [
  { key: 'den-50', label: 'Đến 50.000 đ', max: 50_000 },
  { key: '50-100', label: '50.000 đến 100.000 đ', min: 50_000, max: 100_000 },
  {
    key: '100-200',
    label: '100.000 đến 200.000 đ',
    min: 100_000,
    max: 200_000,
  },
  { key: 'tu-200', label: 'Từ 200.000 đ', min: 200_000 },
] as const satisfies readonly {
  key: string;
  label: string;
  min?: number;
  max?: number;
}[];

/** `key` cũng là giá trị `sort` của API. */
export const SORT_OPTIONS = [
  { key: 'default', label: 'Mới nhất' },
  { key: 'best-selling', label: 'Bán chạy' },
  { key: 'discount', label: 'Giảm nhiều nhất' },
  { key: 'price-asc', label: 'Giá thấp trước' },
  { key: 'price-desc', label: 'Giá cao trước' },
  { key: 'name-asc', label: 'Tên A đến Z' },
] as const;

export type PriceRangeKey = (typeof PRICE_RANGES)[number]['key'];
export type SortKey = (typeof SORT_OPTIONS)[number]['key'];

/** Những gì khách đang chọn ở trang danh sách; đọc từ địa chỉ trang và ghi ngược lại được. */
export interface ProductFilter {
  q: string;
  category: string | null;
  brand: string | null;
  price: PriceRangeKey | null;
  inStock: boolean;
  /** Chỉ món đang giảm giá. */
  sale: boolean;
  sort: SortKey;
  /** Số lần đã bấm "Xem thêm", cộng 1. */
  page: number;
}

export type SearchParams = Record<string, string | string[] | undefined>;

export function parseProductFilter(params: SearchParams): ProductFilter {
  const text = (name: string) => {
    const value = params[name];
    return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  };
  const page = Number.parseInt(text('page'), 10);

  return {
    q: text('q'),
    category: text('category') || null,
    brand: text('brand') || null,
    price: PRICE_RANGES.find(({ key }) => key === text('price'))?.key ?? null,
    inStock: text('stock') === '1',
    sale: text('sale') === '1',
    sort:
      SORT_OPTIONS.find(({ key }) => key === text('sort'))?.key ?? 'default',
    page: Number.isNaN(page) ? 1 : Math.min(Math.max(page, 1), MAX_PAGE),
  };
}

/** Địa chỉ trang sau khi đổi vài lựa chọn. Đổi gì cũng quay về đầu danh sách, trừ khi truyền `page`. */
export function productsHref(
  filter: ProductFilter,
  change: Partial<ProductFilter> = {}
): string {
  const next = { ...filter, page: 1, ...change };
  const params = new URLSearchParams();
  if (next.q) params.set('q', next.q);
  if (next.category) params.set('category', next.category);
  if (next.brand) params.set('brand', next.brand);
  if (next.price) params.set('price', next.price);
  if (next.inStock) params.set('stock', '1');
  if (next.sale) params.set('sale', '1');
  if (next.sort !== 'default') params.set('sort', next.sort);
  if (next.page > 1) params.set('page', String(next.page));

  const query = params.toString();
  return query ? `/products?${query}` : '/products';
}

/** Trang mọi món đang giảm giá. */
export const DISCOUNTS_HREF = '/products?sale=1&sort=discount';

export function categoryHref(slug: string): string {
  return `/products?category=${encodeURIComponent(slug)}`;
}

/** Đường từ danh mục gốc tới danh mục có `slug`; rỗng nếu shop không có danh mục đó. */
export function findCategoryPath(
  categories: readonly PublicCategoryTreeItem[],
  slug: string | null | undefined
): PublicCategoryTreeItem[] {
  if (!slug) return [];
  for (const category of categories) {
    if (category.slug === slug) return [category];
    const below = findCategoryPath(category.children ?? [], slug);
    if (below.length > 0) return [category, ...below];
  }
  return [];
}
