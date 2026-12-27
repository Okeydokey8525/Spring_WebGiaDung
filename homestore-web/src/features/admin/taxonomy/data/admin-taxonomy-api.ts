import { adminRequest } from '@/features/admin/request';

export interface CategoryPictures {
  imageUrl: string | null;
  bannerUrl: string | null;
  bannerPhoneUrl: string | null;
}

/** Máy chủ ghi đè cả danh mục, thiếu ô nào là mất ô đó. */
export interface SaveCategory {
  name: string;
  /** Để trống thì máy chủ đặt theo tên. */
  slug?: string;
  description?: string | null;
  parentId?: number | null;
  active: boolean;
  imageUrl?: string | null;
  sortOrder: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface CategoryResponse extends CategoryPictures {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  parentId: number | null;
  active: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
}

/** Máy chủ ghi đè cả hãng, thiếu ô nào là mất ô đó. */
export interface SaveBrand {
  name: string;
  slug?: string;
  description?: string | null;
  logoUrl?: string | null;
  websiteUrl?: string | null;
  sortOrder?: number;
  active: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface BrandResponse {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  sortOrder: number;
  active: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
}

export const fetchAdminCategories = () =>
  adminRequest<CategoryResponse[]>('/categories');

export const createAdminCategory = (body: SaveCategory) =>
  adminRequest<CategoryResponse>('/categories', { method: 'POST', body });

export const updateAdminCategory = (id: number, body: SaveCategory) =>
  adminRequest<CategoryResponse>(`/categories/${id}`, { method: 'PUT', body });

export const deleteAdminCategory = (id: number) =>
  adminRequest<void>(`/categories/${id}`, { method: 'DELETE' });

export const saveCategoryPictures = (id: number, body: CategoryPictures) =>
  adminRequest<CategoryResponse>(`/categories/${id}/pictures`, {
    method: 'PUT',
    body,
  });

export async function fetchCategorySpecs(id: number): Promise<string[]> {
  return (await adminRequest<{ names: string[] }>(`/categories/${id}/specs`))
    .names;
}

export const saveCategorySpecs = (id: number, names: string[]) =>
  adminRequest(`/categories/${id}/specs`, { method: 'PUT', body: { names } });

export const fetchAdminBrands = () => adminRequest<BrandResponse[]>('/brands');

export const createAdminBrand = (body: SaveBrand) =>
  adminRequest<BrandResponse>('/brands', { method: 'POST', body });

export const updateAdminBrand = (id: number, body: SaveBrand) =>
  adminRequest<BrandResponse>(`/brands/${id}`, { method: 'PUT', body });

export const deleteAdminBrand = (id: number) =>
  adminRequest<void>(`/brands/${id}`, { method: 'DELETE' });
