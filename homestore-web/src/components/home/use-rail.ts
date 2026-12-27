'use client';

import { useEffect, useRef, useState } from 'react';

/** Vừa vuốt hoặc bấm xong thì để yên một lúc cho khách xem. */
const REST_MS = 8000;

const visibleItems = (list: HTMLElement) =>
  [...list.children].filter(
    (item): item is HTMLElement =>
      item instanceof HTMLElement && item.offsetWidth > 0
  );

const stepWidth = ([first, second]: HTMLElement[]) =>
  second ? second.offsetLeft - first.offsetLeft : 0;

/**
 * Hàng tự nhích từng ô. Đứng yên khi rê chuột, chạm, đang chọn bằng bàn phím, đang mở một bảng chọn,
 * nằm ngoài màn hình, hoặc máy bật giảm chuyển động.
 */
export function useRail(stepMs: number) {
  const row = useRef<HTMLUListElement>(null);
  const isHeld = useRef(false);
  const restUntil = useRef(0);
  /** Số ô đang có; 0 khi mọi ô đã nằm vừa trong khung. */
  const [count, setCount] = useState(0);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const list = row.current;
    if (!list) return;
    const look = () => {
      const width = stepWidth(visibleItems(list));
      if (width) setCurrent(Math.round(list.scrollLeft / width));
    };
    const measure = () => {
      setCount(
        list.scrollWidth > list.clientWidth + 8 ? visibleItems(list).length : 0
      );
      look();
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(list);
    list.addEventListener('scroll', look, { passive: true });
    return () => {
      sizes.disconnect();
      list.removeEventListener('scroll', look);
    };
  }, []);

  const step = (direction: 1 | -1) => {
    const list = row.current;
    if (!list) return;
    const width = stepWidth(visibleItems(list));
    if (!width) return;
    const end = list.scrollWidth - list.clientWidth;
    let left = (Math.round(list.scrollLeft / width) + direction) * width;
    if (direction > 0 && list.scrollLeft >= end - 4) left = 0;
    if (direction < 0 && list.scrollLeft < 4) left = end;
    list.scrollTo({
      left,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  };

  const canMove = count > 1;
  useEffect(() => {
    const list = row.current;
    if (!list || !canMove) return;
    let isSeen = false;
    const view = new IntersectionObserver(
      ([entry]) => {
        isSeen = entry.isIntersecting;
      },
      { threshold: 0.4 }
    );
    view.observe(list);
    const timer = window.setInterval(() => {
      if (
        isSeen &&
        !isHeld.current &&
        Date.now() > restUntil.current &&
        !document.hidden &&
        !document.querySelector('dialog[open]') &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        step(1);
    }, stepMs);
    return () => {
      view.disconnect();
      window.clearInterval(timer);
    };
  }, [canMove, stepMs]);

  const rest = () => {
    restUntil.current = Date.now() + REST_MS;
  };

  return {
    row,
    count,
    current,
    canMove,
    move: (direction: 1 | -1) => {
      rest();
      step(direction);
    },
    /** Gắn vào khung bọc cả hàng và các nút. */
    pausing: {
      onPointerEnter: (event: React.PointerEvent) => {
        if (event.pointerType === 'mouse') isHeld.current = true;
      },
      onPointerLeave: () => {
        isHeld.current = false;
      },
      onFocus: (event: React.FocusEvent) => {
        if (event.target.matches(':focus-visible')) isHeld.current = true;
      },
      onBlur: () => {
        isHeld.current = false;
      },
      onTouchStart: rest,
      onTouchEnd: rest,
    },
  };
}
