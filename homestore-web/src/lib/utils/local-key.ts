let last = 0;

/**
 * Khóa cho danh sách đang sửa trên màn hình, không gửi lên máy chủ.
 * Không dùng crypto.randomUUID: hàm đó không có khi mở web qua http trong mạng nhà.
 */
export function localKey(): string {
  last += 1;
  return `moi-${Date.now()}-${last}`;
}
