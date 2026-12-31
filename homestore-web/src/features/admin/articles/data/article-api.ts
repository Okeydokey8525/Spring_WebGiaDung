import { adminRequest } from '@/features/admin/request';
import type { ArticleTopic } from '@/features/articles/model/article';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';

export interface SaveArticle {
  title: string;
  body: string;
  /** Null thì máy tự xếp chuyên mục theo chữ trong bài. */
  topic: ArticleTopic | null;
  coverImageUrl: string | null;
  /** Không có dấu #. */
  tags: string[];
  /** Khách đọc được từ ngày này. */
  publishedOn: string;
  productIds: number[] | null;
  hidden?: boolean;
}

export interface Article extends SaveArticle {
  id: number;
  slug: string;
  topic: ArticleTopic;
  isWaiting: boolean;
  hidden: boolean;
}

export interface ArticlePage {
  items: Article[];
  page: number;
  totalPages: number;
}

/** Chuyên mục, hashtag máy tìm thấy trong bài và các món khách sẽ thấy dưới bài. */
export interface ArticlePreview {
  topic: ArticleTopic;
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
