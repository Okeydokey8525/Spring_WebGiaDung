import 'server-only';

import type { Metadata } from 'next';
import { SHOP_NAME } from '@/lib/config/shop';

/** Địa chỉ thật của web, ví dụ https://ten-mien.vn. Chưa có thì Google không được đọc web. */
export const siteUrl =
  process.env.HOMESTORE_SITE_URL?.trim().replace(/\/+$/, '') || null;

export const absoluteUrl = (path: string) =>
  new URL(path, siteUrl ?? 'http://localhost:3000').toString();

const SHOP_PICTURE = {
  url: '/chia-se.jpg',
  width: 1200,
  height: 630,
  alt: SHOP_NAME,
};

/**
 * Phần Google và Facebook đọc của một trang. `path` là địa chỉ chính: các kiểu lọc, sắp xếp khác nhau
 * của cùng một danh sách đều trỏ về một địa chỉ.
 */
export function pageInfo({
  title,
  description,
  path,
  picture,
  type = 'website',
}: {
  title: string;
  description?: string;
  path: string;
  picture?: string | null;
  type?: 'website' | 'article';
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      title,
      description,
      url: path,
      siteName: SHOP_NAME,
      locale: 'vi_VN',
      images: [picture ? { url: picture } : SHOP_PICTURE],
    },
  };
}
