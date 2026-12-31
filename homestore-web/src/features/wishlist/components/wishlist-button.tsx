'use client';

import React from 'react';
import { useWishlist } from '../context/wishlist-context';
import type { WishlistItem } from '../model/wishlist';
import { cn } from '@/lib/utils/cn';

interface WishlistButtonProps {
  item: WishlistItem;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function WishlistButton({
  item,
  className,
  size = 'md',
}: WishlistButtonProps) {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const active = isInWishlist(item.id);

  const iconSizes = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
  };

  return (
    <button
      type="button"
      aria-label={active ? 'Xóa khỏi yêu thích' : 'Thêm vào yêu thích'}
      aria-pressed={active}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWishlist(item);
      }}
      className={cn(
        'group flex items-center justify-center rounded-full transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]',
        active
          ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
          : 'bg-white/90 text-slate-400 hover:bg-white hover:text-rose-500 shadow-sm border border-slate-200/60',
        size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9',
        className
      )}
    >
      <svg
        className={cn(
          iconSizes[size],
          'transition-transform duration-200 group-hover:scale-110',
          active ? 'fill-rose-500 text-rose-500' : 'fill-transparent stroke-current stroke-2'
        )}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
        />
      </svg>
    </button>
  );
}
