import 'server-only';

const apiOrigin = (
  process.env.HOMESTORE_API_ORIGIN ?? 'http://localhost:18080'
).replace(/\/+$/, '');

export interface PublicBanner {
  id: number;
  title: string;
  wideImageUrl: string;
  phoneImageUrl: string;
  categorySlug: string | null;
  productSlug: string | null;
  opensDiscounts: boolean;
  /** MAIN trượt ở giữa, SIDE đứng hai bên (ảnh lớn của nó là ảnh đứng). */
  place: 'MAIN' | 'SIDE';
  endsOn: string | null;
}

/** Các banner tới ngày hiện, mới nhất trước. API hỏng thì trang chủ chỉ thiếu banner. */
export async function fetchPublicBanners(): Promise<PublicBanner[]> {
  try {
    const response = await fetch(`${apiOrigin}/api/v1/banners`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    return response.ok ? ((await response.json()) as PublicBanner[]) : [];
  } catch {
    return [];
  }
}
