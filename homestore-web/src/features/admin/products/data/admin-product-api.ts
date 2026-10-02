import { getCsrfToken } from '@/lib/auth/client';

const ADMIN_PRODUCTS_ROOT = '/api/backend/v1/admin/products';
const ADMIN_VARIANTS_ROOT = '/api/backend/v1/admin/variants';
const ADMIN_INVENTORY_ROOT = '/api/backend/v1/admin/inventory';
const ADMIN_MEDIA_ROOT = '/api/backend/v1/admin/media';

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
  active: boolean;
  archived: boolean;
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
  active: boolean;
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

export interface AdminInventory {
  id: number;
  variantId: number;
  quantityOnHand: number;
  reservedQuantity: number;
  availableQuantity: number;
  lowStockThreshold: number;
  allowBackorder: boolean;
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
    seoTitle?: string;
    seoDescription?: string;
    active: boolean;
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
  variantId: number,
  payload: {
    sku: string;
    barcode?: string;
    title: string;
    price: number;
    compareAtPrice?: number;
    costPrice?: number;
    active: boolean;
  }
): Promise<AdminVariant> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_VARIANTS_ROOT}/${variantId}`, {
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

export async function updateAdminInventory(
  variantId: number,
  payload: {
    quantityOnHand: number;
    lowStockThreshold: number;
    allowBackorder: boolean;
  }
): Promise<AdminInventory> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_INVENTORY_ROOT}/variant/${variantId}`, {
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
    throw new Error(err?.detail || 'Không thể cập nhật tồn kho');
  }

  return (await response.json()) as AdminInventory;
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
