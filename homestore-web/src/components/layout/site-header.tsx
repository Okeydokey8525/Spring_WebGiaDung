import React from 'react';
import Link from 'next/link';
import { Container } from '@/components/ui';
import { CartBadge } from '@/features/cart/components/cart-badge';
import { cartTarget } from '@/features/cart/fly-to-cart';
import { DISCOUNTS_HREF } from '@/features/catalog/model/product-filter';
import { SHOP_NAME, type ShopContact } from '@/lib/config/shop';
import { CategoryMenuButton } from './category-menu-button';
import { SearchAutocomplete } from './search-autocomplete';
import { BasketIcon, ChatIcon, GridIcon, PhoneIcon, UserIcon } from './site-icons';

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-sun)]';

const contactClass = `min-h-[46px] items-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] px-4 font-bold text-[var(--color-brand-hover)] ${focusRing}`;

const iconLinkClass = `inline-flex h-[46px] w-[46px] items-center justify-center rounded-[var(--radius-control)] text-white hover:bg-[var(--color-brand-hover)] ${focusRing}`;

interface SiteHeaderProps {
  contact: ShopContact;
  /** Có món đang giảm giá. */
  hasSale: boolean;
  isAdmin: boolean;
  isOrderingOpen: boolean;
}

export function SiteHeader({
  contact,
  hasSale,
  isAdmin,
  isOrderingOpen,
}: SiteHeaderProps) {
  return (
    <>
      <header className="z-30 w-full bg-[var(--color-brand)] text-white lg:sticky lg:top-0">
        <Container>
          <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 pb-4 pt-3.5 lg:grid-cols-[auto_auto_1fr_auto] lg:gap-x-3 lg:pt-4 xl:gap-x-4">
            <Link
              href="/"
              className={`inline-flex min-h-[46px] w-fit items-center whitespace-nowrap rounded-[var(--radius-control)] font-editorial text-[25px] font-extrabold leading-none lg:text-[28px] xl:text-[34px] ${focusRing}`}
            >
              {SHOP_NAME}
            </Link>

            <div className="hidden items-center gap-2 lg:flex">
              <CategoryMenuButton
                className={`inline-flex min-h-[50px] items-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] bg-[var(--color-brand-hover)] px-4 font-bold text-white hover:bg-black/40 ${focusRing}`}
              >
                <GridIcon width={20} height={20} />
                Danh mục
              </CategoryMenuButton>
              {hasSale && (
                <Link
                  href={DISCOUNTS_HREF}
                  className={`inline-flex min-h-[50px] items-center whitespace-nowrap rounded-[var(--radius-control)] bg-[var(--color-price)] px-4 font-bold text-white hover:bg-[#9d1a35] ${focusRing}`}
                >
                  Giảm giá
                </Link>
              )}
            </div>

            <div className="col-span-2 row-start-2 lg:col-span-1 lg:row-start-auto">
              <SearchAutocomplete />
            </div>

            <div className="col-start-2 row-start-1 flex items-center gap-1 lg:col-start-auto lg:row-start-auto lg:gap-2">
              {contact.zaloHref && (
                <a
                  href={contact.zaloHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`hidden bg-white xl:inline-flex ${contactClass}`}
                >
                  <ChatIcon width={20} height={20} />
                  Nhắn Zalo
                </a>
              )}
              {contact.callHref && (
                <a
                  href={contact.callHref}
                  className={`inline-flex bg-[var(--color-sun)] ${contactClass}`}
                >
                  <PhoneIcon width={20} height={20} />
                  Gọi shop
                </a>
              )}
              {isAdmin && (
                <Link
                  href="/admin"
                  className={`hidden min-h-[46px] items-center rounded-[var(--radius-control)] px-3 font-bold underline underline-offset-4 hover:bg-[var(--color-brand-hover)] lg:inline-flex ${focusRing}`}
                >
                  Quản trị
                </Link>
              )}
              <Link
                href="/account"
                aria-label="Tài khoản"
                className={`${iconLinkClass} ${contact.callHref ? 'max-lg:hidden' : ''}`}
              >
                <UserIcon aria-hidden="true" width={24} height={24} />
              </Link>
              {isOrderingOpen && (
                <Link
                  href="/cart"
                  aria-label="Giỏ hàng"
                  className={`${iconLinkClass} max-lg:hidden`}
                >
                  <span className="relative" {...cartTarget}>
                    <BasketIcon width={26} height={26} />
                    <CartBadge />
                  </span>
                </Link>
              )}
            </div>
          </div>
        </Container>
      </header>
      <div className="dan-lan h-9 shrink-0" aria-hidden="true" />
    </>
  );
}
