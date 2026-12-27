'use client';

import React from 'react';
import { useCart } from '../context/cart-context';

export function CartBadge() {
  const { itemCount } = useCart();

  if (itemCount <= 0) {
    return null;
  }

  return (
    <span className="absolute -right-2 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-sun)] px-1 text-[13px] font-bold leading-none text-[var(--color-brand-hover)] ring-2 ring-[var(--color-brand-hover)]">
      {itemCount > 99 ? '99+' : itemCount}
      <span className="sr-only"> món trong giỏ</span>
    </span>
  );
}
