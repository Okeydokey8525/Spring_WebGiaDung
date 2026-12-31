import { adminRequest as request } from '@/features/admin/request';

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
  /** Ảnh chụp riêng loại này; phải nằm trong `images` của món. */
  images: string[];
}

export interface GoodsSpec {
  name: string;
  value: string;
}

/** Thông số nên hỏi cho một danh mục, kèm những gì shop từng ghi. */
export interface SpecSuggestion {
  name: string;
  values: string[];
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
  specs: GoodsSpec[];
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
    images: string[];
    sku?: string;
    diameterCm?: number;
  }[];
}

export interface StockReceiptItem {
  productId: number;
  sku: string;
  product: string;
  kind: string;
  quantity: number;
}

export interface StockReceiptResult {
  productId: number;
  sku: string;
  quantityAfter: number;
  alreadyReceived: boolean;
}

export const findReceiptSku = (sku: string) =>
  request<StockReceiptItem>(`/goods/receipts/sku?${new URLSearchParams({ sku })}`);

export const receiveStock = (receiptCode: string, sku: string, quantity: number) =>
  request<StockReceiptResult>('/goods/receipts', { method: 'POST', body: { receiptCode, sku, quantity } });

export interface GoodsChoice {
  id: number;
  name: string;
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

export const suggestSpecs = (categoryId: number) =>
  request<SpecSuggestion[]>(`/categories/${categoryId}/spec-suggestions`);

export async function uploadPhoto(photo: Blob): Promise<string> {
  const form = new FormData();
  form.set('file', photo, 'anh.jpg');
  const { url } = await request<{ url: string }>('/images', {
    method: 'POST',
    body: form,
  });
  return url;
}

/** `rootId` là nhóm lớn chứa danh mục này; nhóm lớn thì là chính nó. */
export interface CategoryChoice extends GoodsChoice {
  rootId: number;
}

/** Danh mục đang bật, danh mục con đứng ngay sau danh mục cha; và các hãng đang bật. */
export async function fetchChoices(): Promise<{
  categories: CategoryChoice[];
  brands: GoodsChoice[];
}> {
  type Row = GoodsChoice & { active: boolean; parentId?: number | null };
  const [categories, brands] = await Promise.all([
    request<Row[]>('/categories'),
    request<Row[]>('/brands'),
  ]);
  const active = categories.filter((category) => category.active);
  const childrenOf = (
    parentId: number | null,
    rootId?: number
  ): CategoryChoice[] =>
    active
      .filter((category) => (category.parentId ?? null) === parentId)
      .flatMap(({ id, name }) => [
        { id, name, rootId: rootId ?? id },
        ...childrenOf(id, rootId ?? id),
      ]);

  return {
    categories: childrenOf(null),
    brands: brands.filter((brand) => brand.active),
  };
}
