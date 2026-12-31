import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils/cn';
import { productsHref, type ProductFilter } from '../model/product-filter';

const button =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[var(--color-border)] px-2 font-semibold focus-visible:outline-2 focus-visible:outline-[var(--color-brand)]';

export function ProductPages({
  filter,
  total,
}: {
  filter: ProductFilter;
  total: number;
}) {
  if (total < 2) return null;
  const { page } = filter;
  const pages = [
    ...new Set([
      1,
      Math.max(1, page - 1),
      page,
      Math.min(total, page + 1),
      total,
    ]),
  ].sort((a, b) => a - b);
  const control = (target: number, label: string, glyph: string) =>
    target < 1 || target > total || target === page ? (
      <span
        className={cn(button, 'text-[var(--color-muted)] opacity-50')}
        aria-label={label}
        aria-disabled="true"
      >
        {glyph}
      </span>
    ) : (
      <Link
        className={button}
        href={productsHref(filter, { page: target })}
        aria-label={label}
      >
        {glyph}
      </Link>
    );

  return (
    <nav
      aria-label="Phân trang sản phẩm"
      className="mt-7 flex flex-wrap items-center justify-center gap-1.5"
    >
      {control(1, 'Trang đầu', '«')}
      {control(page - 1, 'Trang trước', '‹')}
      {pages.map((number, index) => (
        <React.Fragment key={number}>
          {index > 0 && number - pages[index - 1] > 1 && (
            <span aria-hidden="true">…</span>
          )}
          <Link
            href={productsHref(filter, { page: number })}
            aria-current={number === page ? 'page' : undefined}
            aria-label={`Trang ${number}`}
            className={cn(
              button,
              number === page && 'bg-[var(--color-brand)] text-white'
            )}
          >
            {number}
          </Link>
        </React.Fragment>
      ))}
      {control(page + 1, 'Trang sau', '›')}
      {control(total, 'Trang cuối', '»')}
    </nav>
  );
}
