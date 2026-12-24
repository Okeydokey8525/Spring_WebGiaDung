'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import type { PublicCategoryTreeItem } from '@/features/catalog/model/public-product';
import { DISCOUNTS_HREF } from '@/features/catalog/model/product-filter';
import type { ShopContact } from '@/lib/config/shop';
import { CATEGORY_MENU_ID } from './category-menu-button';
import { ChatIcon, CloseIcon, PhoneIcon } from './site-icons';

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]';

interface CategoryMenuProps {
  categories: PublicCategoryTreeItem[];
  contact: ShopContact;
  hasSale: boolean;
  isAdmin: boolean;
  isSignedIn: boolean;
}

/**
 * Bảng danh mục: phủ kín màn hình trên điện thoại, là một khung giữa trang trên máy tính.
 * Dùng <dialog> để trình duyệt tự lo phím Esc, giữ focus bên trong và trả focus về nút đã bấm.
 */
export function CategoryMenu({
  categories,
  contact,
  hasSale,
  isAdmin,
  isSignedIn,
}: CategoryMenuProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  const otherLinks = [
    { href: '/news', label: 'Tin tức' },
    { href: '/orders', label: 'Tra cứu đơn hàng' },
    { href: '/account', label: isSignedIn ? 'Tài khoản' : 'Đăng nhập' },
    ...(isAdmin ? [{ href: '/admin', label: 'Quản trị' }] : []),
  ];

  return (
    <dialog
      ref={dialogRef}
      id={CATEGORY_MENU_ID}
      aria-labelledby="bang-danh-muc-ten"
      onClick={(event) => {
        // Bấm ra nền tối (chính thẻ dialog) hoặc bấm một link thì đóng bảng.
        const target = event.target as HTMLElement;
        if (target === event.currentTarget || target.closest('a')) close();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-white p-0 text-[var(--color-primary)] backdrop:bg-[#0f4634]/60 lg:mx-auto lg:mt-24 lg:h-fit lg:max-h-[calc(100dvh-8rem)] lg:max-w-4xl lg:rounded-[var(--radius-surface)]"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between bg-[var(--color-brand)] py-3 pl-4 pr-2 text-white lg:pl-6 lg:pr-3">
        <h2
          id="bang-danh-muc-ten"
          className="font-editorial text-[26px] font-extrabold leading-none"
        >
          Danh mục
        </h2>
        <button
          type="button"
          onClick={close}
          className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-control)] px-3 font-bold hover:bg-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-sun)]"
        >
          Đóng
          <CloseIcon aria-hidden="true" width={22} height={22} />
        </button>
      </div>

      <div className="px-4 pb-10 pt-2 lg:px-6 lg:pb-6">
        {hasSale && (
          <Link
            href={DISCOUNTS_HREF}
            className={`mt-2 flex min-h-14 items-center rounded-[var(--radius-surface)] bg-[var(--color-price)] px-4 font-editorial text-[23px] font-bold leading-tight text-white hover:bg-[#9d1a35] lg:mt-3 ${focusRing}`}
          >
            Hàng đang giảm giá
          </Link>
        )}
        <ul className="grid lg:grid-cols-2 lg:gap-x-10">
          {categories.map((category) => {
            const children = category.children ?? [];

            return (
              <li
                key={category.id}
                className="grid grid-cols-[72px_1fr] items-start gap-4 border-b-2 border-[var(--color-brand-soft)] py-4"
              >
                <GoodsArt
                  name={pickGoodsArt(
                    category.name,
                    ...children.map((child) => child.name)
                  )}
                  className="h-[72px] w-[72px] rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] p-2"
                />
                <div>
                  <Link
                    href={`/products?category=${encodeURIComponent(category.slug)}`}
                    className={`flex min-h-11 w-fit items-center rounded-[var(--radius-control)] font-editorial text-[23px] font-bold leading-tight text-[var(--color-brand-hover)] hover:underline ${focusRing}`}
                  >
                    {category.name}
                  </Link>
                  {children.length > 0 && (
                    <ul className="mt-1 flex flex-wrap gap-2">
                      {children.map((child) => (
                        <li key={child.id}>
                          <Link
                            href={`/products?category=${encodeURIComponent(child.slug)}`}
                            className={`inline-flex min-h-11 items-center rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] px-3.5 font-medium hover:bg-[var(--color-sun)] ${focusRing}`}
                          >
                            {child.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <Link
          href="/products"
          className={`mt-5 flex min-h-[52px] items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-5 font-bold text-white hover:bg-[var(--color-brand-hover)] ${focusRing}`}
        >
          Tất cả các món
        </Link>

        <ul className="mt-4 flex flex-wrap gap-x-6">
          {otherLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className={`inline-flex min-h-12 items-center rounded-[var(--radius-control)] font-semibold underline underline-offset-4 ${focusRing}`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        {(contact.callHref || contact.zaloHref) && (
          <div className="mt-3 flex gap-2.5 lg:hidden">
            {contact.callHref && (
              <a
                href={contact.callHref}
                className={`flex min-h-14 flex-1 items-center justify-center gap-2.5 rounded-[var(--radius-control)] bg-[var(--color-price)] font-bold text-white ${focusRing}`}
              >
                <PhoneIcon width={22} height={22} />
                Gọi shop
              </a>
            )}
            {contact.zaloHref && (
              <a
                href={contact.zaloHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex min-h-14 flex-1 items-center justify-center gap-2.5 rounded-[var(--radius-control)] bg-[var(--color-brand)] font-bold text-white ${focusRing}`}
              >
                <ChatIcon width={22} height={22} />
                Nhắn Zalo
              </a>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
