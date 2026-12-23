import React from 'react';
import Link from 'next/link';

export interface BreadcrumbLink {
  href: string;
  label: string;
}

/** Đường quay lại các trang phía trên; trang hiện tại đã có tên ở tiêu đề nên không lặp lại. */
export function Breadcrumb({ links }: { links: BreadcrumbLink[] }) {
  return (
    <nav aria-label="Bạn đang ở">
      <ol className="flex flex-wrap items-center gap-x-2 text-[15px] text-[var(--color-muted)]">
        {links.map((link, index) => (
          <li key={link.href} className="flex items-center gap-x-2">
            {index > 0 && <span aria-hidden="true">/</span>}
            <Link
              href={link.href}
              className="inline-flex min-h-11 items-center rounded-[var(--radius-control)] underline-offset-4 hover:text-[var(--color-brand)] hover:underline focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
