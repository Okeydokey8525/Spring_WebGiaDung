'use client';

import React, { useEffect, useRef, useState } from 'react';
import { spacedPhone, type ShopContact } from '@/lib/config/shop';
import {
  ChatIcon,
  CloseIcon,
  HeadsetIcon,
  MessengerIcon,
  PhoneIcon,
} from './site-icons';

const ITEM_STEP = 72;
const CLOSED = { width: '60px', borderRadius: '30px' };
const OPEN = { width: '224px', borderRadius: '12px' };

/** Đứng yên ở trạng thái cuối, nên bấm đóng giữa chừng vẫn chạy tiếp từ đó. */
const timing = (duration: number, delay = 0): KeyframeAnimationOptions => {
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    duration: isStill ? 1 : duration,
    delay: isStill ? 0 : delay,
    easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
    fill: 'both',
  };
};
const finished = (animations: Animation[]) =>
  Promise.all(animations.map((animation) => animation.finished)).catch(
    () => undefined
  );

/**
 * Nút Hỗ trợ ở góc phải: bấm thì từng nút nhỏ bay lên rồi giãn ra thành chữ, bấm lại thì thu về.
 * Cách liên hệ nào shop chưa điền thì không hiện; chưa điền gì thì không có nút này.
 */
export function SupportButton({ contact }: { contact: ShopContact }) {
  const [isOpen, setIsOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const turn = useRef(0);

  const ways = [
    contact.zaloHref && {
      href: contact.zaloHref,
      label: 'Nhắn Zalo',
      note: spacedPhone(contact.zaloHref.split('/').pop() ?? ''),
      icon: <ChatIcon width={22} height={22} />,
    },
    contact.callHref && {
      href: contact.callHref,
      label: 'Gọi shop',
      note: spacedPhone(contact.callHref.replace('tel:', '')),
      icon: <PhoneIcon width={22} height={22} />,
    },
    contact.messengerHref && {
      href: contact.messengerHref,
      label: 'Messenger',
      note: 'Trang Facebook',
      icon: <MessengerIcon width={24} height={24} />,
    },
  ].filter((way) => way !== null && way !== '');

  const toggle = async (next: boolean) => {
    const items = [...(list.current?.children ?? [])] as HTMLElement[];
    if (next === isOpen || !list.current) return;
    setIsOpen(next);
    const mine = ++turn.current;

    const rise = () =>
      finished(
        items.map((item, index) => {
          const fromBelow = items.length - index;
          const frames = [
            { transform: `translateY(${fromBelow * ITEM_STEP}px)`, opacity: 0 },
            { transform: 'none', opacity: 1 },
          ];
          return item.animate(
            next ? frames : frames.reverse(),
            timing(340, next ? (fromBelow - 1) * 60 : index * 50)
          );
        })
      );
    const widen = () =>
      finished(
        items.flatMap((item) => {
          const pill = item.firstElementChild as HTMLElement;
          const label = pill.lastElementChild as HTMLElement;
          return [
            pill.animate(next ? [CLOSED, OPEN] : [OPEN, CLOSED], timing(340)),
            label.animate(
              next
                ? [{ opacity: 0 }, { opacity: 1 }]
                : [{ opacity: 1 }, { opacity: 0 }],
              timing(200, next ? 120 : 0)
            ),
          ];
        })
      );

    if (next) {
      list.current.style.visibility = 'visible';
      await rise();
      if (mine === turn.current) await widen();
    } else {
      await widen();
      if (mine === turn.current) await rise();
      if (mine === turn.current && list.current)
        list.current.style.visibility = 'hidden';
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const onClick = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) toggle(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') toggle(false);
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  });

  if (ways.length === 0) return null;

  return (
    <div
      ref={box}
      className="nut-ho-tro fixed bottom-[calc(98px+env(safe-area-inset-bottom))] right-3 z-30 w-[58px] lg:bottom-6 lg:right-5 lg:w-[68px]"
    >
      <ul ref={list} className="invisible absolute bottom-full right-0 pb-3">
        {ways.map(({ href, label, note, icon }) => (
          <li key={label} className="mt-3 flex justify-end opacity-0">
            <a
              href={href}
              {...(href.startsWith('https:') && {
                target: '_blank',
                rel: 'noopener noreferrer',
              })}
              className="flex h-[60px] w-[60px] items-center gap-3 overflow-hidden whitespace-nowrap rounded-[30px] border border-[var(--color-border)] bg-white px-2 font-bold shadow-[0_5px_18px_rgb(23_51_42/0.14)] hover:bg-[var(--color-surface-subtle)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]"
            >
              <span className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
                {icon}
              </span>
              <span className="leading-tight opacity-0">
                {label}
                <span className="block text-sm font-normal text-[var(--color-muted)]">
                  {note}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => toggle(!isOpen)}
        className="grid h-[58px] w-full place-content-center place-items-center rounded-full bg-[var(--color-brand)] text-[13px] font-bold text-white shadow-[0_5px_18px_rgb(15_70_52/0.35)] ring-2 ring-white hover:bg-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] lg:h-[68px]"
      >
        {isOpen ? (
          <CloseIcon aria-hidden="true" width={26} height={26} />
        ) : (
          <HeadsetIcon width={26} height={26} />
        )}
        {isOpen ? 'Đóng' : 'Hỗ trợ'}
      </button>
    </div>
  );
}
