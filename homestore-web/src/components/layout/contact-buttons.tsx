import React from 'react';
import type { ShopContact } from '@/lib/config/shop';
import { cn } from '@/lib/utils/cn';
import { ChatIcon, PhoneIcon } from './site-icons';

const buttonClass =
  'flex min-h-14 flex-1 items-center justify-center gap-2.5 whitespace-nowrap rounded-[var(--radius-control)] px-4 font-bold text-white focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-sun)]';

/** Hai nút Gọi shop, Nhắn Zalo; nút nào chưa có số thì ẩn, không có cả hai thì không hiện gì. */
export function ContactButtons({
  contact,
  className,
  itemClassName,
  callColor = 'red',
}: {
  contact: ShopContact;
  className?: string;
  itemClassName?: string;
  /** Dùng "green" khi bên cạnh đã có nút Mua ngay màu đỏ. */
  callColor?: 'red' | 'green';
}) {
  if (!contact.callHref && !contact.zaloHref) return null;

  return (
    <div className={cn('flex gap-2.5', className)}>
      {contact.callHref && (
        <a
          href={contact.callHref}
          className={cn(
            buttonClass,
            callColor === 'red'
              ? 'bg-[var(--color-price)]'
              : 'bg-[var(--color-brand)]',
            itemClassName
          )}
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
          className={cn(buttonClass, 'bg-[var(--color-brand)]', itemClassName)}
        >
          <ChatIcon width={22} height={22} />
          Nhắn Zalo
        </a>
      )}
    </div>
  );
}
