export type BannerPosition =
  | 'HERO_SLIDER'
  | 'TOP_PROMO'
  | 'SIDEBAR'
  | 'FOOTER_PROMO';

export interface AdminBanner {
  id: string;
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  targetUrl: string;
  position: BannerPosition;
  sortOrder: number;
  active: boolean;
}
