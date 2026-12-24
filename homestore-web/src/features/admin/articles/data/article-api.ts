import { adminRequest } from '@/features/admin/request';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';

export interface SaveArticle {
  title: string;
  body: string;
  coverImageUrl: string | null;
  /** Không có dấu #. */
  tags: string[];
  /** Khách đọc được từ ngày này. */
  publishedOn: string;
}

export interface Article extends SaveArticle {
  id: number;
  slug: string;
  isWaiting: boolean;
}

export interface ArticlePage {
  items: Article[];
  page: number;
  totalPages: number;
}

/** Hashtag máy tìm thấy trong bài và các món khách sẽ thấy dưới bài. */
export interface ArticlePreview {
  tags: string[];
  products: PublicProductSummary[];
}

export const fetchArticles = (page: number) =>
  adminRequest<ArticlePage>(`/articles?page=${page}`);

export const fetchArticle = (id: number) =>
  adminRequest<Article>(`/articles/${id}`);

/** Không lưu gì; `tags` là null thì máy tự chọn hashtag. */
export const previewArticle = (
  title: string,
  body: string,
  tags: string[] | null
) =>
  adminRequest<ArticlePreview>('/articles/preview', {
    method: 'POST',
    body: { title, body, tags },
  });

export const createArticle = (article: SaveArticle) =>
  adminRequest<Article>('/articles', { method: 'POST', body: article });

export const updateArticle = (id: number, article: SaveArticle) =>
  adminRequest<Article>(`/articles/${id}`, { method: 'PUT', body: article });

export const removeArticle = (id: number) =>
  adminRequest<void>(`/articles/${id}`, { method: 'DELETE' });
