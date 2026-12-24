import 'server-only';

import type {
  ArticleDetail,
  ArticleSummary,
  ArticleTopic,
} from '../model/article';

const apiOrigin = (
  process.env.HOMESTORE_API_ORIGIN ?? 'http://localhost:18080'
).replace(/\/+$/, '');

export interface ArticlePage {
  items: ArticleSummary[];
  page: number;
  totalPages: number;
}

/** Null khi API hỏng: trang tin báo lỗi, trang chủ chỉ thiếu khối tin. */
export async function fetchArticles({
  topic,
  tag,
  page = 0,
  size,
}: {
  topic?: ArticleTopic;
  tag?: string;
  page?: number;
  size: number;
}): Promise<ArticlePage | null> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  if (topic) params.set('topic', topic);
  if (tag) params.set('tag', tag);
  try {
    const response = await fetch(`${apiOrigin}/api/v1/articles?${params}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    return response.ok ? ((await response.json()) as ArticlePage) : null;
  } catch {
    return null;
  }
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
