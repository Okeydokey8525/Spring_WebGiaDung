import type { AuthUser, StaffPart } from '@/lib/auth/types';

export interface AdminNavItem {
  href: string;
  label: string;
  /** Phần được giao mới mở được. `OWNER`: chỉ chủ shop. Bỏ trống: ai làm cho shop cũng mở được. */
  part?: StaffPart | 'OWNER';
}

/** Việc làm hằng ngày: có mặt ở cột trái trên máy tính và thanh dưới trên điện thoại. */
export const adminDailyNavigation = [
  { href: '/admin', label: 'Hôm nay' },
  { href: '/admin/orders', label: 'Đơn hàng', part: 'ORDERS' },
  { href: '/admin/products/new', label: 'Đăng món', part: 'GOODS' },
  { href: '/admin/products', label: 'Hàng hóa', part: 'GOODS' },
] as const satisfies readonly AdminNavItem[];

/**
 * Việc thỉnh thoảng mới làm. Trang chưa lưu được vào máy chủ (thanh toán, hình ảnh, giá)
 * không đưa vào đây, để chủ shop khỏi nhập rồi tưởng khách đã thấy.
 */
export const adminOtherNavigation: readonly AdminNavItem[] = [
  { href: '/admin/promotions', label: 'Giảm giá', part: 'PROMOTIONS' },
  { href: '/admin/sales', label: 'Số liệu', part: 'SALES' },
  { href: '/admin/articles', label: 'Tin tức', part: 'NEWS' },
  { href: '/admin/homepage', label: 'Trang chủ', part: 'BANNERS' },
  { href: '/admin/banners', label: 'Banner', part: 'BANNERS' },
  { href: '/admin/categories', label: 'Danh mục', part: 'CATEGORIES' },
  { href: '/admin/brands', label: 'Hãng', part: 'GOODS' },
  { href: '/admin/customers', label: 'Khách hàng', part: 'CUSTOMERS' },
  { href: '/admin/feedback', label: 'Phản hồi khách hàng', part: 'CUSTOMERS' },
  { href: '/admin/shop', label: 'Thông tin shop', part: 'OWNER' },
  { href: '/admin/staff', label: 'Tài khoản', part: 'OWNER' },
  { href: '/admin/changes', label: 'Nhật ký', part: 'OWNER' },
  { href: '/admin/password', label: 'Đổi mật khẩu' },
  { href: '/admin/security', label: 'Xác thực hai lớp' },
];

export function isCurrentAdminPath(pathname: string, href: string): boolean {
  if (href === '/admin' || href === '/admin/products/new')
    return pathname === href;
  if (href === '/admin/products' && pathname === '/admin/products/new')
    return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export const mayOpen = (user: AuthUser, { part }: Partial<AdminNavItem>) =>
  !part ||
  user.role === 'ADMIN' ||
  (part !== 'OWNER' && user.parts.includes(part));

/** Trang không có trong menu thì chỉ chủ shop mở được. Máy chủ vẫn tự kiểm tra quyền ở từng yêu cầu. */
export function mayOpenPath(user: AuthUser, pathname: string): boolean {
  const page = [...adminDailyNavigation, ...adminOtherNavigation].find(
    ({ href }) => isCurrentAdminPath(pathname, href)
  );
  return mayOpen(user, page ?? { part: 'OWNER' });
}
