import { getCsrfToken } from '@/lib/auth/client';

const ADMIN_ROOT = '/api/backend/v1/admin';

export type GoodsTab = 'all' | 'selling' | 'low' | 'out' | 'hidden';

export interface GoodsRow {
  id: number;
  slug: string;
  name: string;
  categoryName: string;
  onSale: boolean;
  imageUrl: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  kindCount: number;
  quantity: number;
  soldOut: boolean;
  runningLow: boolean;
}

export interface GoodsPage {
  items: GoodsRow[];
  total: number;
  counts: Record<GoodsTab, number>;
}

export interface GoodsKind {
  id: number;
  title: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  quantity: number;
}

interface GoodsBase {
  name: string;
  categoryId: number;
  brandId: number | null;
  shortDescription: string | null;
  description: string | null;
  onSale: boolean;
  weightGrams: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  images: string[];
}

export interface Goods extends GoodsBase {
  id: number;
  slug: string;
  kinds: GoodsKind[];
}

export interface SaveGoods extends GoodsBase {
  kinds: {
    id: number | null;
    title: string | null;
    price: number;
    compareAtPrice: number | null;
    quantity: number;
    /** Số lượng lúc mở trang; máy chủ chỉ cộng trừ phần chênh để không đè lên đơn vừa đặt. */
    quantitySeen: number | null;
  }[];
}

export interface GoodsChoice {
  id: number;
  name: string;
}

/** Thông báo trong lỗi này viết cho chủ shop đọc, hiện thẳng lên màn hình được. */
export class GoodsError extends Error {}

async function request<T>(
  path: string,
  { method = 'GET', body }: { method?: string; body?: unknown } = {}
): Promise<T> {
  let response: Response;
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (method !== 'GET') {
      const csrf = await getCsrfToken();
      headers[csrf.headerName] = csrf.token;
    }
    if (body !== undefined && !(body instanceof FormData))
      headers['Content-Type'] = 'application/json';

    response = await fetch(`${ADMIN_ROOT}${path}`, {
      method,
      credentials: 'include',
      cache: 'no-store',
      headers,
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new GoodsError('Mạng đang chậm hoặc mất. Kiểm tra mạng rồi bấm lại.');
  }

  if (response.ok) return (await response.json()) as T;
  if (response.status === 401 || response.status === 403)
    throw new GoodsError(
      'Đã hết phiên đăng nhập. Tải lại trang để đăng nhập lại.'
    );

  const problem = (await response.json().catch(() => null)) as {
    detail?: string;
    errors?: Record<string, string>;
  } | null;
  if (response.status < 500 && problem) {
    const messages = Object.values(problem.errors ?? {});
    if (messages.length > 0)
      throw new GoodsError([...new Set(messages)].join(' '));
    if (problem.detail) throw new GoodsError(problem.detail);
  }
  throw new GoodsError('Máy chủ đang trục trặc. Đợi một lát rồi bấm lại.');
}

export function fetchGoods(
  tab: GoodsTab,
  query: string,
  page: number,
  size: number
): Promise<GoodsPage> {
  const params = new URLSearchParams({
    tab,
    q: query,
    page: String(page),
    size: String(size),
  });
  return request(`/goods?${params}`);
}

export const fetchGoodsById = (id: number) => request<Goods>(`/goods/${id}`);

export const createGoods = (goods: SaveGoods) =>
  request<Goods>('/goods', { method: 'POST', body: goods });

export const updateGoods = (id: number, goods: SaveGoods) =>
  request<Goods>(`/goods/${id}`, { method: 'PUT', body: goods });

export const setGoodsOnSale = (id: number, onSale: boolean) =>
  request<Goods>(`/goods/${id}/on-sale`, { method: 'PUT', body: { onSale } });

export async function suggestCategory(name: string): Promise<number | null> {
  const { categoryId } = await request<{ categoryId: number | null }>(
    `/goods/category-suggestion?${new URLSearchParams({ name })}`
  );
  return categoryId;
}

export async function uploadPhoto(photo: Blob): Promise<string> {
  const form = new FormData();
  form.set('file', photo, 'anh.jpg');
  const { url } = await request<{ url: string }>('/images', {
    method: 'POST',
    body: form,
  });
  return url;
}

/** Danh mục đang bật, danh mục con đứng ngay sau danh mục cha; và các hãng đang bật. */
export async function fetchChoices(): Promise<{
  categories: GoodsChoice[];
  brands: GoodsChoice[];
}> {
  type Row = GoodsChoice & { active: boolean; parentId?: number | null };
  const [categories, brands] = await Promise.all([
    request<Row[]>('/categories'),
    request<Row[]>('/brands'),
  ]);
  const active = categories.filter((category) => category.active);
  const childrenOf = (parentId: number | null): Row[] =>
    active
      .filter((category) => (category.parentId ?? null) === parentId)
      .flatMap((category) => [category, ...childrenOf(category.id)]);

  return {
    categories: childrenOf(null),
    brands: brands.filter((brand) => brand.active),
  };
}

export async function countWaitingOrders(): Promise<number> {
  const { totalElements } = await request<{ totalElements: number }>(
    '/orders?status=PENDING&page=0&size=1'
  );
  return totalElements;
}
