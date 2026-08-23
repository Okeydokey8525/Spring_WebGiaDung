import 'server-only';

import type {
  PublicProductPage,
  PublicProductDetail,
  PublicCategoryTreeItem,
  PublicBrand,
} from '@/features/catalog/model/public-product';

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

export async function fetchPublicProductBySlug(
  slug: string
): Promise<PublicProductDetail | null> {
  try {
    const encodedSlug = encodeURIComponent(slug);
    const response = await fetch(`${apiOrigin}/api/v1/products/${encodedSlug}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (response.status === 404 || !response.ok) {
      return null;
    }

    return (await response.json()) as PublicProductDetail;
  } catch {
    return null;
  }
}

export async function fetchPublicCategories(): Promise<PublicCategoryTreeItem[]> {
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

    return (await response.json()) as PublicCategoryTreeItem[];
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
