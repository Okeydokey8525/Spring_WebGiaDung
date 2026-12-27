import 'server-only';

import {
  PRICE_RANGES,
  PRODUCTS_PER_PAGE,
  type ProductFilter,
} from '@/features/catalog/model/product-filter';
import type {
  PublicProductPage,
  PublicProductDetail,
  PublicProductSummary,
  PublicCategoryTreeItem,
  PublicBrand,
} from '@/features/catalog/model/public-product';
import type { SearchReading } from '@/features/catalog/model/search-reading';

const apiOrigin = (
  process.env.HOMESTORE_API_ORIGIN ?? 'http://localhost:18080'
).replace(/\/+$/, '');

export async function fetchPublicProducts({
  page = 0,
  size = 24,
}: {
  page?: number;
  size?: number;
} = {}): Promise<PublicProductPage> {
  try {
    const url = new URL(`${apiOrigin}/api/v1/products`);
    url.searchParams.set('page', String(page));
    url.searchParams.set('size', String(size));

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      return {
        items: [],
        page: 0,
        size,
        totalElements: 0,
        totalPages: 0,
      };
    }

    return (await response.json()) as PublicProductPage;
  } catch {
    return {
      items: [],
      page: 0,
      size,
      totalElements: 0,
      totalPages: 0,
    };
  }
}

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${apiOrigin}/api/v1${path}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

/** API nhận tối đa 100 món mỗi lần; lấy theo gói là bội số của một lượt "Xem thêm". */
const MAX_REQUEST_SIZE = PRODUCTS_PER_PAGE * 8;

/** Mọi món từ đầu tới lượt "Xem thêm" hiện tại. Trả null khi API hỏng, để không báo nhầm là shop hết hàng. */
export async function searchProducts(filter: ProductFilter): Promise<{
  items: PublicProductSummary[];
  total: number;
  reading: SearchReading | null;
} | null> {
  const params = new URLSearchParams({ sort: filter.sort });
  if (filter.q) params.set('q', filter.q);
  if (filter.category) params.set('category', filter.category);
  if (filter.brand) params.set('brand', filter.brand);
  if (filter.inStock) params.set('inStock', 'true');
  if (filter.sale) params.set('discounted', 'true');
  const range: { min?: number; max?: number } | undefined = PRICE_RANGES.find(
    ({ key }) => key === filter.price
  );
  if (range?.min) params.set('minPrice', String(range.min));
  if (range?.max) params.set('maxPrice', String(range.max));

  const wanted = filter.page * PRODUCTS_PER_PAGE;
  const size = Math.min(wanted, MAX_REQUEST_SIZE);
  params.set('size', String(size));

  const pages = await Promise.all(
    Array.from({ length: Math.ceil(wanted / size) }, (_, page) =>
      getJson<PublicProductPage>(`/products?${params}&page=${page}`)
    )
  );
  if (pages.some((page) => page === null)) return null;

  return {
    items: pages.flatMap((page) => page?.items ?? []).slice(0, wanted),
    total: pages[0]?.totalElements ?? 0,
    reading: pages[0]?.reading ?? null,
  };
}

/** Món còn hàng của một nhóm, hàng mới trước. */
export async function fetchGoodsOf(
  categorySlug: string,
  size: number
): Promise<PublicProductSummary[]> {
  const params = new URLSearchParams({
    category: categorySlug,
    inStock: 'true',
    size: String(size),
  });
  return (await getJson<PublicProductPage>(`/products?${params}`))?.items ?? [];
}

export async function fetchRelatedProducts(
  slug: string,
  size: number
): Promise<PublicProductSummary[]> {
  return (
    (await getJson<PublicProductSummary[]>(
      `/products/${encodeURIComponent(slug)}/related?size=${size}`
    )) ?? []
  );
}

/** Danh mục chưa có món nào đang bán thì khách không thấy, để khỏi bấm vào trang trống. */
function withoutEmpty(
  categories: PublicCategoryTreeItem[]
): PublicCategoryTreeItem[] {
  return categories
    .filter((category) => category.productCount > 0)
    .map((category) => ({
      ...category,
      children: withoutEmpty(category.children ?? []),
    }));
}

/** Null chỉ khi shop không có món đó. API hỏng thì ném lỗi, để trang không báo nhầm là món đã bị gỡ. */
export async function fetchPublicProductBySlug(
  slug: string
): Promise<PublicProductDetail | null> {
  const response = await fetch(
    `${apiOrigin}/api/v1/products/${encodeURIComponent(slug)}`,
    {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    }
  );
  if (response.status === 404) return null;
  if (!response.ok)
    throw new Error(`Không đọc được món hàng (${response.status})`);
  return (await response.json()) as PublicProductDetail;
}

export async function fetchPublicCategories(): Promise<
  PublicCategoryTreeItem[]
> {
  try {
    const response = await fetch(`${apiOrigin}/api/v1/categories`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      return [];
    }

    return withoutEmpty((await response.json()) as PublicCategoryTreeItem[]);
  } catch {
    return [];
  }
}

export async function fetchPublicBrands(): Promise<PublicBrand[]> {
  try {
    const response = await fetch(`${apiOrigin}/api/v1/brands`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      return [];
    }

    return (await response.json()) as PublicBrand[];
  } catch {
    return [];
  }
}
