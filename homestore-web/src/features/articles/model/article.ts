import type { PublicProductSummary } from '@/features/catalog/model/public-product';

/** Ảnh đầu bài; trang viết bài cắt sẵn đúng tỉ lệ này. */
export const COVER_RATIO = 16 / 9;

/** Chuyên mục, xếp đúng thứ tự hiện trên trang tin. */
export const TOPICS = {
  TIPS: 'Mẹo dùng đồ',
  NEW_GOODS: 'Hàng mới về',
  OFFERS: 'Khuyến mãi',
  SHOP_NEWS: 'Tin của shop',
} as const;

export type ArticleTopic = keyof typeof TOPICS;

export const topicList = Object.keys(TOPICS) as ArticleTopic[];

export interface ArticleSummary {
  title: string;
  slug: string;
  summary: string;
  topic: ArticleTopic;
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

export interface NewsFilter {
  topic?: ArticleTopic;
  tag?: string;
  /** Chữ khách gõ để tìm bài. */
  q?: string;
}

export const NEWS_VIEW_PERIODS = [
  { value: 'day', label: 'Hôm nay' },
  { value: 'week', label: '7 ngày' },
  { value: 'month', label: '30 ngày' },
] as const;

export type NewsViewPeriod = (typeof NEWS_VIEW_PERIODS)[number]['value'];

export const newsHref = ({
  topic,
  tag,
  q,
  page = 0,
}: NewsFilter & { page?: number } = {}) => {
  const params = new URLSearchParams();
  if (topic) params.set('topic', topic);
  if (tag) params.set('tag', tag);
  if (q) params.set('q', q);
  if (page > 0) params.set('page', String(page + 1));
  return params.size > 0 ? `/news?${params}` : '/news';
};

/** Một khúc của bài: chữ, hoặc một tấm ảnh kèm chú thích. */
export type BodyPart = { text: string } | { url: string; caption: string };

/** Ảnh nằm riêng một dòng, viết kiểu Markdown. Máy chủ đọc cùng cách này ở `PictureText.java`. */
const PICTURE_LINE =
  /^!\[([^\]\n]*)\]\((\/media\/[0-9a-f]{32}-1200\.(?:webp|jpg))\)[ \t\r]*$/m;

export function readBody(body: string): BodyPart[] {
  const pieces = body.split(PICTURE_LINE);
  const parts: BodyPart[] = [];
  for (let at = 0; at < pieces.length; at += 3) {
    if (at > 0) parts.push({ caption: pieces[at - 2], url: pieces[at - 1] });
    const text = pieces[at].trim();
    if (text) parts.push({ text });
  }
  return parts;
}

export function writeBody(parts: BodyPart[]): string {
  return parts
    .map((part) =>
      'text' in part
        ? part.text.trim()
        : `![${part.caption.replaceAll('[', '(').replaceAll(']', ')').trim()}](${part.url})`
    )
    .filter(Boolean)
    .join('\n\n');
}

/** Các đoạn của phần chữ. Dòng chỉ có hashtag thì bỏ, vì hashtag đã nằm cuối bài. */
export function paragraphsOf(body: string): string[] {
  return body
    .replace(/^[ \t]*(#[\p{L}\p{N}_]+[ \t]*)+$/gmu, '')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export function articleHeading(text: string): string | undefined {
  return text.match(/^(?:#{2,3}\s+)([^\n]+)$/)?.[1].trim();
}

export function articleOutline(body: string) {
  return readBody(body).flatMap((part, index) =>
    'text' in part
      ? paragraphsOf(part.text).flatMap((paragraph, line) => {
          const title = articleHeading(paragraph);
          return title ? [{ title, id: `muc-${index}-${line}` }] : [];
        })
      : []
  );
}
