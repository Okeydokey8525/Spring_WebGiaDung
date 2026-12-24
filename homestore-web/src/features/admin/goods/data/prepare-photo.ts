import { AdminError } from '@/features/admin/request';

const LONGEST_SIDE = 1600;

/**
 * Thu nhỏ ảnh ngay trên điện thoại trước khi gửi: ảnh chụp 5 MB còn vài trăm KB nên mạng 4G yếu vẫn lên nhanh.
 * Trình duyệt cũng xoay ảnh đúng chiều ở bước này, máy chủ không làm lại.
 *
 * `crop` cắt về đúng tỉ lệ, `position` 0 đến 100 giống `object-position` của CSS nên khớp với ảnh xem trước.
 */
export async function preparePhoto(
  file: File,
  crop?: { ratio: number; position: number }
): Promise<Blob> {
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new AdminError('Không đọc được ảnh này. Chọn ảnh khác.');
  }

  const ratio = crop?.ratio ?? picture.width / picture.height;
  const width = Math.min(picture.width, picture.height * ratio);
  const height = Math.min(picture.height, picture.width / ratio);
  const kept = (crop?.position ?? 50) / 100;

  const scale = Math.min(1, LONGEST_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));

  const context = canvas.getContext('2d');
  if (!context) throw new AdminError('Máy hết bộ nhớ. Đóng bớt ứng dụng khác.');
  // Ảnh PNG nền trong suốt chuyển sang JPEG sẽ thành nền đen nếu không tô trắng trước.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(
    picture,
    (picture.width - width) * kept,
    (picture.height - height) * kept,
    width,
    height,
    0,
    0,
    canvas.width,
    canvas.height
  );
  picture.close();

  const photo = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.88)
  );
  if (!photo) throw new AdminError('Không đọc được ảnh này. Chọn ảnh khác.');
  return photo;
}
