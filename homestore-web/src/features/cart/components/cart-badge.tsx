'use client';

import React from 'react';
import { useCart } from '../context/cart-context';

export function CartBadge() {
  const { itemCount } = useCart();

  if (itemCount <= 0) {
    return null;
  }

  return (
    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-brand-hover)] px-1 text-[10px] font-bold text-white shadow-sm ring-1 ring-white animate-in zoom-in-50 duration-200">
      {itemCount > 99 ? '99+' : itemCount}
    </span>
  );
}
