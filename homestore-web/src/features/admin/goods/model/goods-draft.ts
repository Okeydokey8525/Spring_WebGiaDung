import { localKey } from '@/lib/utils/local-key';
import type { Goods, SaveGoods, SpecSuggestion } from '../data/goods-api';

/** Bằng số máy chủ cho phép ở `SaveGoodsRequest.java`. */
export const MAX_SPECS = 20;

export interface KindDraft {
  key: string;
  id: number | null;
  sku?: string;
  title: string;
  price: string;
  oldPrice: string;
  quantity: string;
  quantitySeen: number | null;
  images: string[];
}

export interface SpecDraft {
  key: string;
  name: string;
  value: string;
  /** Dòng tự thêm thì gõ được cả tên; dòng gợi ý chỉ điền nội dung. */
  isOwn: boolean;
}

/** Nội dung các ô đang gõ. Số giữ dạng chuỗi chữ số để ô trống vẫn là ô trống. */
export interface GoodsDraft {
  name: string;
  categoryId: number | null;
  brandId: number | null;
  shortDescription: string;
  description: string;
  onSale: boolean;
  weight: string;
  length: string;
  width: string;
  height: string;
  images: string[];
  hasKinds: boolean;
  kinds: KindDraft[];
  specs: SpecDraft[];
}

export type DraftErrors = Record<string, string>;

const text = (value: number | null) => (value === null ? '' : String(value));
const number = (value: string) => (value === '' ? null : Number(value));

export function newKind(): KindDraft {
  return {
    key: localKey(),
    id: null,
    title: '',
    price: '',
    oldPrice: '',
    quantity: '',
    quantitySeen: null,
    images: [],
  };
}

export const newSpec = (
  name: string,
  value: string,
  isOwn = false
): SpecDraft => ({ key: localKey(), name, value, isOwn });

/** Đổi danh mục: giữ dòng đã có chữ, bỏ gợi ý cũ còn trống, thêm gợi ý mới. */
export function withSuggestions(
  specs: SpecDraft[],
  suggestions: SpecSuggestion[]
): SpecDraft[] {
  const kept = specs.filter((spec) => spec.isOwn || spec.value.trim());
  const names = new Set(kept.map(({ name }) => nameKey(name)));
  return [
    ...kept,
    ...suggestions
      .filter(({ name }) => !names.has(nameKey(name)))
      .map(({ name }) => newSpec(name, '')),
  ].slice(0, Math.max(kept.length, MAX_SPECS));
}

const nameKey = (name: string) =>
  name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi-VN');

export function emptyDraft(): GoodsDraft {
  return {
    name: '',
    categoryId: null,
    brandId: null,
    shortDescription: '',
    description: '',
    onSale: true,
    weight: '',
    length: '',
    width: '',
    height: '',
    images: [],
    hasKinds: false,
    kinds: [newKind()],
    specs: [],
  };
}

export function draftFrom(goods: Goods): GoodsDraft {
  return {
    name: goods.name,
    categoryId: goods.categoryId,
    brandId: goods.brandId,
    shortDescription: goods.shortDescription ?? '',
    description: goods.description ?? '',
    onSale: goods.onSale,
    weight: text(goods.weightGrams),
    length: text(goods.lengthCm),
    width: text(goods.widthCm),
    height: text(goods.heightCm),
    images: goods.images,
    hasKinds: goods.kinds.length > 1,
    kinds:
      goods.kinds.length > 0
        ? goods.kinds.map((kind) => ({
            key: String(kind.id),
            id: kind.id,
            sku: kind.sku,
            title: kind.title,
            price: text(kind.price),
            oldPrice: text(kind.compareAtPrice),
            quantity: text(kind.quantity),
            quantitySeen: kind.quantity,
            images: kind.images,
          }))
        : [newKind()],
    specs: goods.specs.map(({ name, value }) => newSpec(name, value)),
  };
}

/** Khóa của mỗi lỗi trùng với id của ô nhập, để đưa con trỏ về đúng chỗ thiếu. */
export function checkDraft(draft: GoodsDraft): DraftErrors {
  const errors: DraftErrors = {};
  if (!draft.name.trim()) errors['mon-ten'] = 'Nhập tên món.';

  draft.kinds.forEach((kind, index) => {
    if (draft.hasKinds && !kind.title.trim())
      errors[`loai-${index}-ten`] = 'Nhập tên loại, ví dụ: cỡ lớn, màu xanh.';
    if (!Number(kind.price)) errors[`loai-${index}-gia`] = 'Nhập giá bán.';
    if (kind.quantity === '')
      errors[`loai-${index}-so-luong`] = 'Nhập số lượng đang có.';
    if (kind.oldPrice && Number(kind.oldPrice) <= Number(kind.price))
      errors[`loai-${index}-gia-cu`] = 'Giá cũ phải cao hơn giá bán.';
  });

  if (draft.categoryId === null)
    errors['mon-danh-muc'] = 'Chọn danh mục cho món này.';

  const names = new Set<string>();
  draft.specs.forEach(({ name, value }, index) => {
    if (!value.trim()) return;
    if (!name.trim()) errors[`thong-so-${index}-ten`] = 'Nhập tên, ví dụ: Màu.';
    else if (names.has(nameKey(name)))
      errors[`thong-so-${index}-ten`] = 'Đã có dòng này ở trên.';
    names.add(nameKey(name));
  });
  return errors;
}

export function toSaveGoods(draft: GoodsDraft, onSale: boolean): SaveGoods {
  return {
    name: draft.name.trim(),
    categoryId: draft.categoryId as number,
    brandId: draft.brandId,
    shortDescription: draft.shortDescription.trim() || null,
    description: draft.description.trim() || null,
    onSale,
    weightGrams: number(draft.weight),
    lengthCm: number(draft.length),
    widthCm: number(draft.width),
    heightCm: number(draft.height),
    images: draft.images,
    kinds: draft.kinds.map((kind) => ({
      id: kind.id,
      title: kind.title.trim() || null,
      price: Number(kind.price),
      compareAtPrice: number(kind.oldPrice),
      quantity: Number(kind.quantity),
      quantitySeen: kind.quantitySeen,
      images: draft.hasKinds
        ? kind.images.filter((url) => draft.images.includes(url))
        : [],
    })),
    specs: draft.specs
      .filter(({ value }) => value.trim())
      .map(({ name, value }) => ({ name: name.trim(), value: value.trim() })),
  };
}

const STORAGE_KEY = 'tram-anh-mon-dang-do';

/** Mở máy ảnh trên điện thoại yếu có thể làm trình duyệt tải lại trang, nên món đang đăng dở được giữ lại. */
export function readStoredDraft(): GoodsDraft | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const draft: GoodsDraft = { ...emptyDraft(), ...JSON.parse(stored) };
    // Bản dở lưu từ trước khi loại có ảnh riêng thì thiếu ô đó.
    return {
      ...draft,
      kinds: draft.kinds.map((kind) => ({ ...newKind(), ...kind })),
    };
  } catch {
    return null;
  }
}

export function storeDraft(draft: GoodsDraft | null) {
  try {
    if (draft) localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Trình duyệt chặn lưu thì vẫn đăng được, chỉ là không giữ được bản dở.
  }
}

export function hasContent(draft: GoodsDraft): boolean {
  return Boolean(
    draft.name.trim() ||
    draft.images.length > 0 ||
    draft.kinds.some((kind) => kind.price || kind.quantity)
  );
}
