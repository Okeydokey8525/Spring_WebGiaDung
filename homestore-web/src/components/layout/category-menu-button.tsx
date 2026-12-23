'use client';

import React from 'react';

export const CATEGORY_MENU_ID = 'bang-danh-muc';

/** Mở bảng danh mục (`CategoryMenu`), dùng ở đầu trang và ở thanh dưới của điện thoại. */
export function CategoryMenuButton({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-controls={CATEGORY_MENU_ID}
      className={className}
      onClick={() => {
        const menu = document.getElementById(CATEGORY_MENU_ID);
        if (menu instanceof HTMLDialogElement && !menu.open) menu.showModal();
      }}
    >
      {children}
    </button>
  );
}
