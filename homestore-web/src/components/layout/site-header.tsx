import React from 'react';
import Link from 'next/link';
import { Container } from '@/components/ui';
import { MobileNavigation } from './mobile-navigation';
import { primaryNavigation } from '@/lib/config/site-navigation';
import { SearchIcon, ShoppingBagIcon, UserIcon } from './site-icons';
import { CartBadge } from '@/features/cart/components/cart-badge';
import { SearchAutocomplete } from './search-autocomplete';

const navigationLinkClass =
  'inline-flex min-h-11 items-center whitespace-nowrap rounded-[var(--radius-control)] px-2.5 text-sm font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-brand-soft)] hover:text-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]';

const utilityIconClass =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-control)] text-[var(--color-primary)] transition-colors hover:bg-[var(--color-brand-soft)] hover:text-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--color-border)] bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
      <Container>
        <div className="flex min-h-16 items-center gap-2">
          <MobileNavigation />

          <Link
            href="/"
            className="inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius-control)] px-1 font-editorial text-2xl font-bold tracking-tight text-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
            aria-label="HomeStore trang chủ"
          >
            HomeStore
          </Link>

          <nav
            aria-label="Điều hướng chính"
            className="ml-3 hidden min-w-0 flex-1 items-center gap-0.5 lg:flex"
          >
            {primaryNavigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={navigationLinkClass}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto hidden shrink-0 items-center gap-1 lg:flex">
            <div className="w-[clamp(12rem,22vw,20rem)]">
              <SearchAutocomplete />
            </div>

            <Link
              href="/account"
              aria-label="Tài khoản"
              title="Tài khoản"
              className={utilityIconClass}
            >
              <UserIcon aria-hidden="true" width={20} height={20} />
            </Link>

            <Link
              href="/cart"
              aria-label="Giỏ hàng"
              title="Giỏ hàng"
              className={`relative ${utilityIconClass}`}
            >
              <ShoppingBagIcon aria-hidden="true" width={20} height={20} />
              <CartBadge />
            </Link>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-0.5 lg:hidden">
            <Link
              href="/products#catalog-search"
              aria-label="Tìm kiếm sản phẩm"
              className={utilityIconClass}
            >
              <SearchIcon aria-hidden="true" width={20} height={20} />
            </Link>

            <Link
              href="/account"
              aria-label="Tài khoản"
              className={utilityIconClass}
            >
              <UserIcon aria-hidden="true" width={20} height={20} />
            </Link>

            <Link
              href="/cart"
              aria-label="Giỏ hàng"
              className={`relative ${utilityIconClass}`}
            >
              <ShoppingBagIcon aria-hidden="true" width={20} height={20} />
              <CartBadge />
            </Link>
          </div>
        </div>
      </Container>

      <div
        className="h-1 w-full bg-gradient-to-r from-[var(--color-brand-soft)] via-[var(--color-accent-warm)] to-[var(--color-brand-soft)]"
        aria-hidden="true"
      />
    </header>
  );
}
