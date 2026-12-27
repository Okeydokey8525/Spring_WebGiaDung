import { dayName, todayDate } from '@/lib/format-date';
import type { Banner, BannerPlace } from '../data/banner-api';

/** Ảnh trên máy tính: banner lớn 5:2, banner đứng 3:4. Trên điện thoại cả hai loại đều 4:3. */
export const COMPUTER_RATIO: Record<BannerPlace, number> = {
  MAIN: 5 / 2,
  SIDE: 3 / 4,
};
export const PHONE_RATIO = 4 / 3;

/** Hoặc đã nằm trên máy chủ (`url`), hoặc vừa chọn và chờ gửi (`file`). */
export interface Picture {
  src: string;
  url?: string;
  file?: File;
  /** Phần giữ lại khi cắt: 0 là mép trên hoặc trái, 100 là mép dưới hoặc phải. */
  position: number;
}

export interface BannerDraft {
  title: string;
  place: BannerPlace;
  wide: Picture | null;
  phone: Picture | null;
  opens: 'all' | 'discounts' | 'category' | 'product';
  categoryId: number | null;
  product: { id: number; name: string } | null;
  startsOn: string;
  endsOn: string;
}

const stored = (url: string): Picture => ({ src: url, url, position: 50 });

export function toDraft(banner?: Banner): BannerDraft {
  if (!banner)
    return {
      title: '',
      place: 'MAIN',
      wide: null,
      phone: null,
      opens: 'all',
      categoryId: null,
      product: null,
      startsOn: todayDate(),
      endsOn: '',
    };
  return {
    title: banner.title,
    place: banner.place,
    wide: stored(banner.wideImageUrl),
    phone: stored(banner.phoneImageUrl),
    opens: banner.productId
      ? 'product'
      : banner.categoryId
        ? 'category'
        : banner.opensDiscounts
          ? 'discounts'
          : 'all',
    categoryId: banner.categoryId,
    product: banner.productId
      ? { id: banner.productId, name: banner.linkName ?? '' }
      : null,
    startsOn: banner.startsOn,
    endsOn: banner.endsOn ?? '',
  };
}

/** Khóa là id của ô cần sửa, xếp đúng thứ tự trên trang. */
export function checkBanner(draft: BannerDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!draft.wide || !draft.phone) errors['banner-anh'] = 'Chọn một ảnh.';
  if (!draft.title.trim()) errors['banner-cau'] = 'Nhập câu ghi trên banner.';
  if (draft.opens === 'category' && !draft.categoryId)
    errors['banner-danh-muc'] = 'Chọn danh mục.';
  if (draft.opens === 'product' && !draft.product)
    errors['banner-mon'] = 'Tìm rồi bấm vào một món.';
  if (!draft.startsOn) errors['banner-bat-dau'] = 'Chọn ngày bắt đầu.';
  if (draft.startsOn && draft.endsOn && draft.endsOn < draft.startsOn)
    errors['banner-ket-thuc'] = 'Phải từ ngày bắt đầu trở đi.';
  return errors;
}

export function showingTime(startsOn: string, endsOn: string | null): string {
  if (!endsOn) return `Từ ${dayName(startsOn)} tới khi gỡ`;
  return startsOn === endsOn
    ? `Chỉ ${dayName(startsOn)}`
    : `Từ ${dayName(startsOn)} đến hết ${dayName(endsOn)}`;
}
