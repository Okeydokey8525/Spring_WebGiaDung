/**
 * Ảnh vẽ sẵn trong `public/anh-banner`, mỗi ảnh có một bản cho máy tính (5:2) và một bản cho điện thoại (4:3).
 * Thêm ảnh: chép hai tệp `<tên>-may-tinh.jpg`, `<tên>-dien-thoai.jpg` vào thư mục đó rồi thêm một dòng ở đây.
 */
export const stockPictures = [
  { name: 'bep-chao-trung', label: 'Bếp, chảo trứng' },
  { name: 'thot-rau-tuoi', label: 'Thớt, rau tươi' },
  { name: 'am-tra-buoi-toi', label: 'Ấm trà buổi tối' },
  { name: 'phong-ngu-chan-ga', label: 'Chăn ga mùa lạnh' },
  { name: 'phong-tam-khan', label: 'Khăn, phòng tắm' },
  { name: 'ro-hop-cat-do', label: 'Rổ, hộp cất đồ' },
  { name: 'don-nha-don-tet', label: 'Dọn nhà đón Tết' },
  { name: 'banh-keo-tet', label: 'Bánh kẹo Tết' },
] as const;

export const stockUrl = (name: string, kind: 'may-tinh' | 'dien-thoai') =>
  `/anh-banner/${name}-${kind}.jpg`;

export async function loadStockPicture(
  name: string,
  kind: 'may-tinh' | 'dien-thoai'
): Promise<File> {
  const response = await fetch(stockUrl(name, kind));
  if (!response.ok) throw new Error(`Picture answered ${response.status}`);
  return new File([await response.blob()], `${name}.jpg`, {
    type: 'image/jpeg',
  });
}
