import { adminRequest } from '@/features/admin/request';

/** Khớp với HomeSection ở máy chủ. */
export type SectionKey =
  | 'QUICK_CATEGORIES'
  | 'DISCOUNTS'
  | 'BEST_SELLERS'
  | 'NEEDS'
  | 'GROUPS'
  | 'VIEWED'
  | 'NEWS';

export interface SectionSetting {
  key: SectionKey;
  shown: boolean;
}

export type GroupMode = 'AUTO' | 'PINNED' | 'HIDDEN';

export interface HomeGroup {
  categoryId: number;
  name: string;
  productCount: number;
  mode: GroupMode;
  /** Số lần khách mua và số lượt xem trong 30 ngày qua. */
  bought: number;
  viewed: number;
  /** Khách đang thấy khối của nhóm này. */
  hasBlock: boolean;
}

export interface HomeSettings {
  sections: SectionSetting[];
  /** Đúng thứ tự khách thấy: nhóm ghim, nhóm tự xếp, rồi nhóm không làm khối. */
  groups: HomeGroup[];
  bestSellerMinimum: number;
  goodsSoldThisWeek: number;
  goodsSoldThisMonth: number;
}

export const fetchHomeSettings = () => adminRequest<HomeSettings>('/home');

export const saveHomeSettings = (settings: {
  sections: SectionSetting[];
  pinnedCategoryIds: number[];
  hiddenCategoryIds: number[];
  bestSellerMinimum: number;
}) => adminRequest<HomeSettings>('/home', { method: 'PUT', body: settings });
