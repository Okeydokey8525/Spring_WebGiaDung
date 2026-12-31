import type { PublicCategoryTreeItem } from './public-product';

export const PRODUCTS_PER_PAGE = 12;
const MAX_PAGE = Math.floor(2_147_483_647 / PRODUCTS_PER_PAGE);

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
  { key: 'views-day', label: 'Xem nhiều hôm nay' },
  { key: 'views-week', label: 'Xem nhiều 7 ngày' },
  { key: 'views-month', label: 'Xem nhiều 30 ngày' },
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
  attributes: number[];
  price: PriceRangeKey | null;
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean;
  /** Chỉ món đang giảm giá. */
  sale: boolean;
  sort: SortKey;
  /** Số trang hiện tại, bắt đầu từ 1. */
  page: number;
}

export type SearchParams = Record<string, string | string[] | undefined>;

export function parseProductFilter(params: SearchParams): ProductFilter {
  const text = (name: string) => {
    const value = params[name];
    return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  };
  const page = Number.parseInt(text('page'), 10);
  const priceAmount = (key: string) => {
    const value = text(key);
    return /^\d{1,12}$/.test(value) ? Number(value) : null;
  };
  const minPrice = priceAmount('min');
  const maxPrice = priceAmount('max');
  const validRange =
    minPrice === null || maxPrice === null || minPrice <= maxPrice;
  const attributes = [params.attribute ?? []]
    .flat()
    .filter((id) => /^\d{1,15}$/.test(id))
    .map(Number)
    .filter((id) => id > 0);

  return {
    q: text('q'),
    category: text('category') || null,
    brand: text('brand') || null,
    attributes: [...new Set(attributes)].slice(0, 24).sort((a, b) => a - b),
    price: PRICE_RANGES.find(({ key }) => key === text('price'))?.key ?? null,
    minPrice: validRange ? minPrice : null,
    maxPrice: validRange ? maxPrice : null,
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
  next.attributes.forEach((id) => params.append('attribute', String(id)));
  if (next.price) params.set('price', next.price);
  if (next.minPrice !== null) params.set('min', String(next.minPrice));
  if (next.maxPrice !== null) params.set('max', String(next.maxPrice));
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
