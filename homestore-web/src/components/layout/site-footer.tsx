import React from 'react';
import Link from 'next/link';
import { Container } from '@/components/ui';
import { SHOP_NAME } from '@/lib/config/shop';

// Trang giao hàng, đổi trả, bảo vệ thông tin khách: thêm vào đây khi chủ shop đã chốt nội dung.
const footerLinks = [
  { href: '/products', label: 'Tất cả các món' },
  { href: '/news', label: 'Tin tức' },
  { href: '/orders', label: 'Tra cứu đơn hàng' },
  { href: '/cart', label: 'Giỏ hàng' },
  { href: '/account', label: 'Tài khoản' },
];

export function SiteFooter() {
  return (
    <footer className="bg-[var(--color-brand)] pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-7 text-white lg:pb-8">
      <Container>
        <p className="font-editorial text-[25px] font-extrabold leading-none lg:text-[34px]">
          {SHOP_NAME}
        </p>
        <p className="mt-2">Đồ dùng trong nhà, giao tận nơi.</p>
        <nav aria-label="Liên kết cuối trang" className="mt-2">
          <ul className="flex flex-wrap gap-x-6">
            {footerLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center rounded-[var(--radius-control)] underline underline-offset-4 hover:text-[var(--color-sun)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-sun)]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </footer>
  );
}
