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
  goodsSoldToday: number;
  goodsSoldThisWeek: number;
  goodsSoldThisMonth: number;
}

export const fetchHomeSettings = () => adminRequest<HomeSettings>('/home');

export interface HomeLayout {
  sections: SectionSetting[];
  pinnedCategoryIds: number[];
  hiddenCategoryIds: number[];
  bestSellerMinimum: number;
}

export interface HomeVersion { id: number; savedAt: string }
export const saveHomeSettings = (settings: HomeLayout) =>
  adminRequest<HomeSettings>('/home', { method: 'PUT', body: settings });
export const saveHomeDraft = (layout: HomeLayout) =>
  adminRequest<{ layout: HomeLayout }>('/home/draft', { method: 'PUT', body: layout });
export const fetchHomeDraft = () => adminRequest<{ layout: HomeLayout | null }>('/home/draft');
export const fetchHomeVersions = () => adminRequest<HomeVersion[]>('/home/versions');
export const fetchHomeVersion = (id: number) => adminRequest<{ layout: HomeLayout }>('/home/versions/' + id);
