import { localKey } from '@/lib/utils/local-key';
import type { Goods, SaveGoods } from '../data/goods-api';

export interface KindDraft {
  key: string;
  id: number | null;
  title: string;
  price: string;
  oldPrice: string;
  quantity: string;
  quantitySeen: number | null;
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
  };
}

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
            title: kind.title,
            price: text(kind.price),
            oldPrice: text(kind.compareAtPrice),
            quantity: text(kind.quantity),
            quantitySeen: kind.quantity,
          }))
        : [newKind()],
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
      title: draft.hasKinds ? kind.title.trim() : null,
      price: Number(kind.price),
      compareAtPrice: number(kind.oldPrice),
      quantity: Number(kind.quantity),
      quantitySeen: kind.quantitySeen,
    })),
  };
}

const STORAGE_KEY = 'tram-anh-mon-dang-do';

/** Mở máy ảnh trên điện thoại yếu có thể làm trình duyệt tải lại trang, nên món đang đăng dở được giữ lại. */
export function readStoredDraft(): GoodsDraft | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? { ...emptyDraft(), ...JSON.parse(stored) } : null;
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
