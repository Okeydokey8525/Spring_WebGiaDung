import type { PublicProductSummary } from '@/features/catalog/model/public-product';

/** Ảnh đầu bài; trang viết bài cắt sẵn đúng tỉ lệ này. */
export const COVER_RATIO = 16 / 9;

export interface ArticleSummary {
  title: string;
  slug: string;
  summary: string;
  coverImageUrl: string | null;
  tags: string[];
  publishedOn: string;
}

export interface ArticleDetail {
  article: ArticleSummary;
  body: string;
  products: PublicProductSummary[];
  others: ArticleSummary[];
}

export const newsHref = (tag?: string, page = 0) => {
  const params = new URLSearchParams();
  if (tag) params.set('tag', tag);
  if (page > 0) params.set('page', String(page + 1));
  return params.size > 0 ? `/news?${params}` : '/news';
};

/** Các đoạn của bài. Dòng chỉ có hashtag thì bỏ, vì hashtag đã nằm cuối bài. */
export function paragraphsOf(body: string): string[] {
  return body
    .replace(/^[ \t]*(#[\p{L}\p{N}_]+[ \t]*)+$/gmu, '')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}
