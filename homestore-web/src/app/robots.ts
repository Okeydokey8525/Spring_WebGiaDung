import type { MetadataRoute } from 'next';
import { absoluteUrl, siteUrl } from '@/lib/seo';

// Đọc địa chỉ web lúc chạy, không giữ bản tạo lúc build.
export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  if (!siteUrl) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin',
        '/account',
        '/cart',
        '/checkout',
        '/orders',
        '/api/',
      ],
    },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
