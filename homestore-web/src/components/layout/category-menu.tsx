'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { CategoryPicture } from '@/components/home/category-picture';
import { categoryHref } from '@/features/catalog/model/home-groups';
import { DISCOUNTS_HREF } from '@/features/catalog/model/product-filter';
import type { PublicCategoryTreeItem } from '@/features/catalog/model/public-product';
import type { ShopContact } from '@/lib/config/shop';
import { cn } from '@/lib/utils/cn';
import { CATEGORY_MENU_ID } from './category-menu-button';
import { ChatIcon, CloseIcon, PhoneIcon } from './site-icons';

/** Rê chuột lướt qua các nhóm để tới chỗ khác thì bảng không nhảy loạn. */
const HOVER_MS = 120;

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-[var(--color-focus-ring)]';

interface CategoryMenuProps {
  categories: PublicCategoryTreeItem[];
  contact: ShopContact;
  hasSale: boolean;
  isAdmin: boolean;
  isSignedIn: boolean;
}

/**
 * Bảng danh mục: cột trái là các nhóm lớn, bên phải là các loại đồ của nhóm đang chọn, có ảnh.
 * Phủ kín màn hình trên điện thoại, là một khung giữa trang trên máy tính.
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
  const hovering = useRef<number>(undefined);
  const [chosenId, setChosenId] = useState<number | null>(null);
  const current =
    categories.find(({ id }) => id === chosenId) ?? categories.at(0);

  const close = () => dialogRef.current?.close();
  const choose = (id: number) => {
    window.clearTimeout(hovering.current);
    setChosenId(id);
  };

  const otherLinks = [
    { href: '/products', label: 'Tất cả các món' },
    { href: '/news', label: 'Tin tức' },
    { href: '/orders', label: 'Tra cứu đơn hàng' },
    { href: '/account', label: isSignedIn ? 'Tài khoản' : 'Đăng nhập' },
    ...(isAdmin ? [{ href: '/admin', label: 'Quản trị' }] : []),
  ];

  const moveByKey = (event: React.KeyboardEvent<HTMLElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const tabs = [
      ...event.currentTarget.querySelectorAll<HTMLElement>('[role=tab]'),
    ];
    const index = tabs.indexOf(document.activeElement as HTMLElement);
    if (!step || index < 0) return;
    event.preventDefault();
    const next = (index + step + tabs.length) % tabs.length;
    tabs[next].focus();
    choose(categories[next].id);
  };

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
      className="m-0 h-dvh max-h-none w-full max-w-none flex-col overflow-hidden bg-white p-0 text-[var(--color-primary)] backdrop:bg-[#0f4634]/60 open:flex lg:mx-auto lg:mt-24 lg:h-[min(680px,calc(100dvh-8rem))] lg:max-w-5xl lg:rounded-[var(--radius-surface)]"
    >
      <div className="flex items-center justify-between bg-[var(--color-brand)] py-2.5 pl-4 pr-2 text-white lg:pl-5 lg:pr-3">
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

      <div className="grid min-h-0 flex-1 grid-cols-[108px_minmax(0,1fr)] lg:grid-cols-[272px_minmax(0,1fr)]">
        <div className="overflow-y-auto overscroll-contain bg-[var(--color-brand-soft)] pb-6">
          {hasSale && (
            <Link
              href={DISCOUNTS_HREF}
              className="flex min-h-14 items-center justify-center bg-[var(--color-price)] px-2 text-center text-[15px] font-bold leading-tight text-white hover:bg-[#9d1a35] focus:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-[var(--color-sun)] lg:justify-start lg:px-5 lg:text-[17px]"
            >
              Đang giảm giá
            </Link>
          )}
          <div
            role="tablist"
            aria-orientation="vertical"
            aria-label="Nhóm hàng"
            onKeyDown={moveByKey}
          >
            {categories.map((category) => {
              const isCurrent = category === current;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  id={`nhom-${category.id}`}
                  aria-selected={isCurrent}
                  aria-controls={`loai-${category.id}`}
                  tabIndex={isCurrent ? 0 : -1}
                  onClick={() => choose(category.id)}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== 'mouse') return;
                    window.clearTimeout(hovering.current);
                    hovering.current = window.setTimeout(
                      () => setChosenId(category.id),
                      HOVER_MS
                    );
                  }}
                  onPointerLeave={() => window.clearTimeout(hovering.current)}
                  className={cn(
                    'group flex w-full flex-col items-center gap-1.5 px-2 py-2.5 text-center text-[14px] font-semibold leading-tight lg:flex-row lg:gap-3 lg:px-4 lg:py-2 lg:text-left lg:text-[17px]',
                    focusRing,
                    isCurrent
                      ? 'bg-white text-[var(--color-brand)]'
                      : 'hover:bg-white/60'
                  )}
                >
                  <CategoryPicture
                    category={category}
                    size={200}
                    className="relative h-14 w-14 shrink-0 rounded-[var(--radius-control)] bg-white lg:h-11 lg:w-11"
                  />
                  {category.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-y-auto overscroll-contain p-3 pb-10 lg:p-6">
          {categories.map((category) => (
            <section
              key={category.id}
              role="tabpanel"
              id={`loai-${category.id}`}
              aria-labelledby={`nhom-${category.id}`}
              hidden={category !== current}
            >
              <Link
                href={categoryHref(category.slug)}
                className={cn(
                  'group flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[var(--radius-control)] pb-1',
                  focusRing
                )}
              >
                <span className="font-editorial text-[25px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-[32px]">
                  {category.name}
                </span>
                <span className="inline-flex min-h-11 items-center font-bold underline underline-offset-4 group-hover:no-underline">
                  Xem tất cả
                </span>
              </Link>
              <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4 lg:gap-x-5 lg:gap-y-6">
                {(category.children ?? []).map((child) => (
                  <li key={child.id}>
                    <Link
                      href={categoryHref(child.slug)}
                      className={cn(
                        'group block rounded-[var(--radius-surface)] text-center',
                        focusRing
                      )}
                    >
                      <CategoryPicture
                        category={child}
                        size={200}
                        className="relative aspect-square rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)]"
                      />
                      <span className="mt-1.5 block text-balance text-[15px] font-semibold leading-tight group-hover:underline lg:text-[17px]">
                        {child.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <ul className="mt-6 flex flex-wrap gap-x-6 border-t-2 border-[var(--color-brand-soft)] pt-3">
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
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:hidden">
              {contact.callHref && (
                <a
                  href={contact.callHref}
                  className="flex min-h-14 items-center justify-center gap-2.5 rounded-[var(--radius-control)] bg-[var(--color-sun)] font-bold text-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]"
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
                  className="flex min-h-14 items-center justify-center gap-2.5 rounded-[var(--radius-control)] bg-[var(--color-brand)] font-bold text-white focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]"
                >
                  <ChatIcon width={22} height={22} />
                  Nhắn Zalo
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
