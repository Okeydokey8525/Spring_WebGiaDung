import 'server-only';

import type { PublicProductSummary } from '@/features/catalog/model/public-product';
import type {
  ArticleDetail,
  ArticleSummary,
  ArticleTopic,
  NewsFilter,
  NewsViewPeriod,
} from '../model/article';

const apiOrigin = (
  process.env.HOMESTORE_API_ORIGIN ?? 'http://localhost:18080'
).replace(/\/+$/, '');

/** Bằng `NewsResponse.LATEST_SIZE` ở máy chủ, để trang 2 nối tiếp đúng trang đầu. */
const PAGE_SIZE = 10;

export interface ArticlePage {
  items: ArticleSummary[];
  page: number;
  totalPages: number;
}

/** Trang tin đã xếp sẵn. Phần nào chưa đủ bài thì là danh sách trống. */
export interface News {
  hotTopics: { tag: string; articles: number; imageUrl: string | null }[];
  featured: ArticleSummary[];
  mostViewed: ArticleSummary[];
  latest: ArticleSummary[];
  totalPages: number;
  popular: ArticleSummary[];
  products: PublicProductSummary[];
  blocks: { topic: ArticleTopic; articles: ArticleSummary[] }[];
}

/** Null khi API hỏng: trang tin báo lỗi, trang chủ chỉ thiếu khối tin. */
async function read<Answer>(path: string): Promise<Answer | null> {
  try {
    const response = await fetch(`${apiOrigin}/api/v1/${path}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    return response.ok ? ((await response.json()) as Answer) : null;
  } catch {
    return null;
  }
}

export const fetchNews = () => read<News>('news');

export const fetchTopArticles = (period: NewsViewPeriod) =>
  read<ArticleSummary[]>(`news/top?period=${period}`);

export function fetchArticles({
  topic,
  tag,
  q,
  page = 0,
  size = PAGE_SIZE,
}: NewsFilter & {
  page?: number;
  size?: number;
}): Promise<ArticlePage | null> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  if (topic) params.set('topic', topic);
  if (tag) params.set('tag', tag);
  if (q) params.set('q', q);
  return read<ArticlePage>(`articles?${params}`);
}

/** Null chỉ khi không có bài đó. API hỏng thì ném lỗi, để trang không báo nhầm là bài đã xóa. */
export async function fetchArticle(
  slug: string
): Promise<ArticleDetail | null> {
  const response = await fetch(
    `${apiOrigin}/api/v1/articles/${encodeURIComponent(slug)}`,
    { headers: { Accept: 'application/json' }, cache: 'no-store' }
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Article API answered ${response.status}`);
  return (await response.json()) as ArticleDetail;
}
