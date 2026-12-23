import type { NextConfig } from 'next';

const apiOrigin = (
  process.env.HOMESTORE_API_ORIGIN ?? 'http://localhost:18080'
).replace(/\/+$/, '');

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      // Ảnh món do shop tải lên; địa chỉ /media/... được lưu trong database.
      {
        source: '/media/:file',
        destination: `${apiOrigin}/api/v1/images/:file`,
      },
      {
        source: '/api/backend/:path*',
        destination: `${apiOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
