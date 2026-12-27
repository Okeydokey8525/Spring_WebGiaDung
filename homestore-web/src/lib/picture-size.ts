const STORED = /^(\/media\/[0-9a-f]{32})-\d+\.(?:webp|jpg)$/;

/**
 * Ảnh shop tải lên có sẵn 3 cỡ WebP (cạnh dài nhất, px). Địa chỉ `.jpg` là của ảnh tải lên trước khi có WebP,
 * máy chủ tự làm bản WebP. Ảnh từ nơi khác giữ nguyên địa chỉ.
 */
export function pictureAt(url: string, size: 200 | 600 | 1200): string {
  return url.replace(STORED, `$1-${size}.webp`);
}

/** Bản JPEG cỡ lớn, cho nơi có thể không đọc được WebP: Facebook, Zalo, ứng dụng ngân hàng. */
export function pictureToShare(url: string): string {
  return url.replace(STORED, '$1-1200.jpg');
}
