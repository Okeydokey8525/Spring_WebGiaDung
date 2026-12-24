import type {
  PublicProductDetail,
  PublicProductSummary,
} from '@/features/catalog/model/public-product';

const STORAGE_KEY = 'gia-dung-tram-anh:vua-xem';
/** Nhiều hơn số món hiện ra, để phần gợi ý biết rõ khách đang tìm gì. */
const KEPT = 8;

/** Mới xem nhất đứng đầu. */
export function readViewed(): string[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? '[]'
    );
    return Array.isArray(saved)
      ? saved.filter((slug) => typeof slug === 'string').slice(0, KEPT)
      : [];
  } catch {
    return [];
  }
}

export function rememberViewed(slug: string) {
  try {
    const others = readViewed().filter((other) => other !== slug);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([slug, ...others].slice(0, KEPT))
    );
  } catch {
    // Trình duyệt chặn lưu thì chỉ mất khối "Vừa xem".
  }
}

/** Máy khách chỉ giữ đường dẫn; tên, giá, còn hàng luôn hỏi lại nên không bao giờ cũ. */
async function loadProduct(slug: string): Promise<PublicProductSummary | null> {
  try {
    const response = await fetch(
      `/api/backend/v1/products/${encodeURIComponent(slug)}`
    );
    if (!response.ok) return null;
    const { media, variants, ...product } =
      (await response.json()) as PublicProductDetail;
    return {
      ...product,
      thumbnail: media?.find((item) => item.isPrimary) ?? media?.[0],
      hasVariants: (variants?.length ?? 0) > 1,
    };
  } catch {
    return null;
  }
}

export async function loadProducts(
  slugs: string[]
): Promise<PublicProductSummary[]> {
  return (await Promise.all(slugs.map(loadProduct))).filter(
    (product) => product !== null
  );
}

/** Các món gần với những món khách đã xem; máy chủ tính, không lưu lại danh sách. */
export async function suggestFrom(
  viewed: string[],
  size: number
): Promise<PublicProductSummary[]> {
  try {
    const params = new URLSearchParams({ size: String(size) });
    viewed.forEach((slug) => params.append('viewed', slug));
    const response = await fetch(
      `/api/backend/v1/products/suggestions?${params}`
    );
    return response.ok
      ? ((await response.json()) as PublicProductSummary[])
      : [];
  } catch {
    return [];
  }
}
