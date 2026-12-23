'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CartBadge } from '@/features/cart/components/cart-badge';
import { cn } from '@/lib/utils/cn';
import { CategoryMenuButton } from './category-menu-button';
import { BasketIcon, GridIcon, HomeIcon, PhoneIcon, ReceiptIcon } from './site-icons';

const itemClass =
  'flex h-[72px] flex-col items-center justify-center gap-[3px] text-[13px] font-semibold leading-tight focus:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-[var(--color-sun)]';

/** Thanh dưới của điện thoại. Shop chưa có số thì chỗ "Gọi shop" thành "Đơn hàng". */
export function MobileBottomBar({ callHref }: { callHref: string | null }) {
  const pathname = usePathname();

  const linkProps = (href: string, isCurrent: boolean) => ({
    href,
    'aria-current': isCurrent ? ('page' as const) : undefined,
    className: cn(itemClass, isCurrent && 'text-[var(--color-sun)]'),
  });

  return (
    <nav
      aria-label="Điều hướng nhanh"
      className="thanh-duoi fixed inset-x-0 bottom-0 z-30 bg-[var(--color-brand-hover)] pb-[env(safe-area-inset-bottom)] text-[#cfe3d9] lg:hidden"
    >
      <div className="dan-lan-nho absolute inset-x-0 -top-3 h-3" aria-hidden="true" />
      <div className="grid grid-cols-4">
        <Link {...linkProps('/', pathname === '/')}>
          <HomeIcon width={26} height={26} />
          Trang chủ
        </Link>
        <CategoryMenuButton className={itemClass}>
          <GridIcon width={26} height={26} />
          Danh mục
        </CategoryMenuButton>
        {callHref ? (
          <a href={callHref} className={itemClass}>
            <PhoneIcon width={26} height={26} />
            Gọi shop
          </a>
        ) : (
          <Link {...linkProps('/orders', pathname.startsWith('/orders'))}>
            <ReceiptIcon width={26} height={26} />
            Đơn hàng
          </Link>
        )}
        <Link {...linkProps('/cart', pathname === '/cart' || pathname === '/checkout')}>
          <span className="relative">
            <BasketIcon width={26} height={26} />
            <CartBadge />
          </span>
          Giỏ hàng
        </Link>
      </div>
    </nav>
  );
}
