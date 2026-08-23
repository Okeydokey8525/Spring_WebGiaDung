import { getCsrfToken } from '@/lib/auth/client';

const ADMIN_CATEGORIES_ROOT = '/api/backend/v1/admin/categories';
const ADMIN_BRANDS_ROOT = '/api/backend/v1/admin/brands';

export interface CategoryResponse {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  parentId?: number | null;
  active: boolean;
}

export interface BrandResponse {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  logoUrl?: string | null;
  websiteUrl?: string | null;
  active: boolean;
}

export interface CreateCategoryPayload {
  name: string;
  slug: string;
  description?: string;
  parentId?: number | null;
  active: boolean;
}

export interface UpdateCategoryPayload {
  name: string;
  slug: string;
  description?: string;
  parentId?: number | null;
  active: boolean;
}

export interface CreateBrandPayload {
  name: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  websiteUrl?: string;
  active: boolean;
}

export interface UpdateBrandPayload {
  name: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  websiteUrl?: string;
  active: boolean;
}

// ----------------- Categories API -----------------

export async function fetchAdminCategories(): Promise<CategoryResponse[]> {
  try {
    const response = await fetch(ADMIN_CATEGORIES_ROOT, {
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

    return (await response.json()) as CategoryResponse[];
  } catch {
    return [];
  }
}

export async function createAdminCategory(
  payload: CreateCategoryPayload
): Promise<CategoryResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(ADMIN_CATEGORIES_ROOT, {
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
    throw new Error(err?.detail || 'Không thể tạo danh mục');
  }

  return (await response.json()) as CategoryResponse;
}

export async function updateAdminCategory(
  id: number,
  payload: UpdateCategoryPayload
): Promise<CategoryResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_CATEGORIES_ROOT}/${id}`, {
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
    throw new Error(err?.detail || 'Không thể cập nhật danh mục');
  }

  return (await response.json()) as CategoryResponse;
}

export async function deleteAdminCategory(id: number): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_CATEGORIES_ROOT}/${id}`, {
    method: 'DELETE',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      [csrf.headerName]: csrf.token,
    },
  });

  if (!response.ok && response.status !== 204) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể xóa danh mục');
  }
}

// ----------------- Brands API -----------------

export async function fetchAdminBrands(): Promise<BrandResponse[]> {
  try {
    const response = await fetch(ADMIN_BRANDS_ROOT, {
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

    return (await response.json()) as BrandResponse[];
  } catch {
    return [];
  }
}

export async function createAdminBrand(
  payload: CreateBrandPayload
): Promise<BrandResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(ADMIN_BRANDS_ROOT, {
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
    throw new Error(err?.detail || 'Không thể tạo thương hiệu');
  }

  return (await response.json()) as BrandResponse;
}

export async function updateAdminBrand(
  id: number,
  payload: UpdateBrandPayload
): Promise<BrandResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_BRANDS_ROOT}/${id}`, {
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
    throw new Error(err?.detail || 'Không thể cập nhật thương hiệu');
  }

  return (await response.json()) as BrandResponse;
}

export async function deleteAdminBrand(id: number): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_BRANDS_ROOT}/${id}`, {
    method: 'DELETE',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      [csrf.headerName]: csrf.token,
    },
  });

  if (!response.ok && response.status !== 204) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể xóa thương hiệu');
  }
}
