/** Slug của danh mục trong shop, hoặc 'all'. */
export type CatalogCategoryKey = string;

export type CatalogSortKey = 'featured' | 'name-asc' | 'name-desc';

export interface CatalogQueryParams {
  q?: string;
  category?: CatalogCategoryKey;
  sort?: CatalogSortKey;
}

export function parseCatalogCategory(
  value: string | string[] | undefined
): CatalogCategoryKey {
  return typeof value === 'string' && value.trim() ? value.trim() : 'all';
}

export function parseCatalogSort(
  value: string | string[] | undefined
): CatalogSortKey {
  if (value === 'name-asc' || value === 'name-desc') return value;
  return 'featured';
}

export function parseCatalogSearch(
  value: string | string[] | undefined
): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ');
}

export function normalizeCatalogSearchText(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('vi-VN')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}
