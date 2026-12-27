'use client';

import React, { useEffect, useRef, useState } from 'react';

const SHOWN_PX = 720;
/** Phần dư ít hơn chừng này thì hiện luôn, khỏi bắt bấm để đọc thêm hai dòng. */
const WORTH_HIDING_PX = 200;

/** Thu gọn phần dài. Trình duyệt không chạy JavaScript thì thấy đủ cả bài. */
export function ReadMore({ children }: { children: React.ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  const [isLong, setIsLong] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!content.current) return;
    // Ảnh trong bài tải xong mới biết chiều cao thật.
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setIsLong(contentRect.height > SHOWN_PX + WORTH_HIDING_PX)
    );
    observer.observe(content.current);
    return () => observer.disconnect();
  }, []);

  const isCut = isLong && !isOpen;

  return (
    <div className="scroll-mt-28">
      <div
        className="relative overflow-hidden"
        style={isCut ? { maxHeight: SHOWN_PX } : undefined}
        // Bấm mục lục hoặc nhảy bằng phím Tab vào phần đang giấu thì mở ra.
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('a[href^="#"]'))
            setIsOpen(true);
        }}
      >
        <div ref={content}>{children}</div>
        {isCut && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-white to-transparent"
          />
        )}
      </div>
      {isLong && (
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={({ currentTarget }) => {
            // Thu lại thì đưa về đầu phần, không để khách rơi xuống giữa trang.
            if (isOpen) currentTarget.parentElement?.scrollIntoView();
            setIsOpen(!isOpen);
          }}
          className="mt-3 min-h-[52px] w-full rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] px-5 font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2"
        >
          {isOpen ? 'Thu gọn' : 'Đọc thêm'}
        </button>
      )}
    </div>
  );
}
