/** Ảnh shop tải lên có sẵn 3 cỡ (cạnh dài nhất, px). Ảnh từ nơi khác giữ nguyên địa chỉ. */
export function pictureAt(url: string, size: 200 | 600 | 1200): string {
  return url.replace(/^(\/media\/[0-9a-f]{32})-\d+\.jpg$/, `$1-${size}.jpg`);
}
