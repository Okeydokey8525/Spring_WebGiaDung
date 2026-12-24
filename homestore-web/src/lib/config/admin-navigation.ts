export interface AdminNavItem {
  href: string;
  label: string;
}

/** Việc làm hằng ngày: có mặt ở cột trái trên máy tính và thanh dưới trên điện thoại. */
export const adminDailyNavigation = [
  { href: '/admin', label: 'Hôm nay' },
  { href: '/admin/orders', label: 'Đơn hàng' },
  { href: '/admin/products/new', label: 'Đăng món' },
  { href: '/admin/products', label: 'Hàng hóa' },
] as const satisfies readonly AdminNavItem[];

/**
 * Việc thỉnh thoảng mới làm. Trang chưa lưu được vào máy chủ (trang chủ, thanh toán, hình ảnh, giá)
 * không đưa vào đây, để chủ shop khỏi nhập rồi tưởng khách đã thấy.
 */
export const adminOtherNavigation: readonly AdminNavItem[] = [
  { href: '/admin/promotions', label: 'Giảm giá' },
  { href: '/admin/sales', label: 'Số liệu' },
  { href: '/admin/articles', label: 'Tin tức' },
  { href: '/admin/banners', label: 'Banner' },
  { href: '/admin/categories', label: 'Danh mục' },
  { href: '/admin/brands', label: 'Hãng' },
  { href: '/admin/customers', label: 'Khách hàng' },
  { href: '/admin/shop', label: 'Thông tin shop' },
];

export function isCurrentAdminPath(pathname: string, href: string): boolean {
  if (href === '/admin' || href === '/admin/products/new')
    return pathname === href;
  if (href === '/admin/products' && pathname === '/admin/products/new')
    return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}
