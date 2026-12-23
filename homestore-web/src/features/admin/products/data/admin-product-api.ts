import { getCsrfToken } from '@/lib/auth/client';

const ADMIN_PRODUCTS_ROOT = '/api/backend/v1/admin/products';

export type CatalogStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export interface AdminProduct {
  id: number;
  categoryId: number;
  brandId?: number | null;
  name: string;
  slug: string;
  shortDescription?: string | null;
  description?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  status: CatalogStatus;
}

export interface AdminVariant {
  id: number;
  productId: number;
  sku: string;
  barcode?: string | null;
  title: string;
  price: number;
  compareAtPrice?: number | null;
  costPrice?: number | null;
  currency: string;
  status: CatalogStatus;
  sortOrder: number;
  attributes: { productAttributeId: number; attributeValueId: number }[];
}

export interface AdminMedia {
  id: number;
  productId: number;
  variantId?: number | null;
  url: string;
  altText?: string | null;
  mediaType: string;
  isPrimary: boolean;
  sortOrder: number;
}

export async function fetchAdminProducts(): Promise<AdminProduct[]> {
  try {
    const response = await fetch(ADMIN_PRODUCTS_ROOT, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return [];
    }

    return (await response.json()) as AdminProduct[];
  } catch {
    return [];
  }
}

export async function fetchAdminProductById(id: number): Promise<AdminProduct | null> {
  try {
    const response = await fetch(`${ADMIN_PRODUCTS_ROOT}/${id}`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as AdminProduct;
  } catch {
    return null;
  }
}

export async function fetchAdminProductVariants(productId: number): Promise<AdminVariant[]> {
  try {
    const response = await fetch(`${ADMIN_PRODUCTS_ROOT}/${productId}/variants`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return [];
    }

    return (await response.json()) as AdminVariant[];
  } catch {
    return [];
  }
}

export async function fetchAdminProductMedia(productId: number): Promise<AdminMedia[]> {
  try {
    const response = await fetch(`${ADMIN_PRODUCTS_ROOT}/${productId}/media`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return [];
    }

    return (await response.json()) as AdminMedia[];
  } catch {
    return [];
  }
}

export async function createAdminProduct(payload: {
  categoryId: number;
  brandId?: number | null;
  name: string;
  slug?: string;
  shortDescription?: string;
  description?: string;
  status?: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  seoTitle?: string;
  seoDescription?: string;
}): Promise<AdminProduct> {
  const csrf = await getCsrfToken();

  const response = await fetch(ADMIN_PRODUCTS_ROOT, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể tạo sản phẩm');
  }

  return (await response.json()) as AdminProduct;
}

export async function createAdminVariant(
  productId: number,
  payload: {
    sku: string;
    barcode?: string;
    title: string;
    price: number;
    compareAtPrice?: number;
    costPrice?: number;
    currency?: string;
    status?: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
    sortOrder?: number;
  }
): Promise<AdminVariant> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_PRODUCTS_ROOT}/${productId}/variants`, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể tạo biến thể sản phẩm');
  }

  return (await response.json()) as AdminVariant;
}

export async function updateAdminProduct(
  id: number,
  payload: {
    categoryId: number;
    brandId?: number | null;
    name: string;
    slug: string;
    shortDescription?: string;
    description?: string;
    seoTitle?: string | null;
    seoDescription?: string | null;
    status: CatalogStatus;
  }
): Promise<AdminProduct> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_PRODUCTS_ROOT}/${id}`, {
    method: 'PUT',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể cập nhật sản phẩm');
  }

  return (await response.json()) as AdminProduct;
}

export async function updateAdminVariant(
  variant: AdminVariant,
  changes: Partial<Pick<AdminVariant, 'sku' | 'title' | 'price' | 'compareAtPrice' | 'costPrice' | 'status'>>
): Promise<AdminVariant> {
  const csrf = await getCsrfToken();
  // The endpoint replaces the whole variant, so everything that did not change has to be sent back too.
  const { sku, barcode, title, price, compareAtPrice, costPrice, currency, status, sortOrder } = variant;
  const payload = {
    sku,
    barcode,
    title,
    price,
    compareAtPrice,
    costPrice,
    currency,
    status,
    sortOrder,
    attributes: variant.attributes.map(({ productAttributeId, attributeValueId }) => ({
      productAttributeId,
      attributeValueId,
    })),
    ...changes,
  };

  const response = await fetch(`${ADMIN_PRODUCTS_ROOT}/${variant.productId}/variants/${variant.id}`, {
    method: 'PUT',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể cập nhật biến thể');
  }

  return (await response.json()) as AdminVariant;
}

export async function createAdminMedia(
  productId: number,
  payload: {
    variantId?: number;
    url: string;
    altText?: string;
    mediaType: string;
    isPrimary: boolean;
    sortOrder: number;
  }
): Promise<AdminMedia> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_PRODUCTS_ROOT}/${productId}/media`, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể thêm hình ảnh');
  }

  return (await response.json()) as AdminMedia;
}
