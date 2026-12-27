import type { StaffPart } from '@/lib/auth/types';

export const staffParts: { part: StaffPart; label: string; does: string }[] = [
  {
    part: 'ORDERS',
    label: 'Đơn hàng',
    does: 'Gọi khách, chốt phí ship, gửi hàng, hủy đơn',
  },
  {
    part: 'CUSTOMERS',
    label: 'Khách hàng',
    does: 'Xem ai đã mua, khóa tài khoản khách',
  },
  {
    part: 'GOODS',
    label: 'Hàng hóa',
    does: 'Đăng món, sửa giá, sửa số lượng, thêm hãng',
  },
  {
    part: 'CATEGORIES',
    label: 'Danh mục',
    does: 'Thêm nhóm hàng, ảnh và thông số của nhóm',
  },
  { part: 'NEWS', label: 'Tin tức', does: 'Viết và sửa bài' },
  {
    part: 'BANNERS',
    label: 'Banner, trang chủ',
    does: 'Đổi banner, xếp thứ tự trang chủ',
  },
  { part: 'PROMOTIONS', label: 'Giảm giá', does: 'Mở và sửa đợt giảm giá' },
  { part: 'SALES', label: 'Số liệu', does: 'Xem tiền bán được' },
];

/** Người bán hàng mới thêm được làm mọi phần; bỏ tích phần nào thì họ không mở được phần đó. */
export const allParts: StaffPart[] = staffParts.map(({ part }) => part);

export function accessText(owner: boolean, parts: StaffPart[]): string {
  if (owner) return 'Quản trị viên';
  const names = staffParts
    .filter(({ part }) => parts.includes(part))
    .map(({ label }) => label);
  return names.length === staffParts.length
    ? 'Bán hàng, làm được mọi phần'
    : `Bán hàng: ${names.join(', ')}`;
}
