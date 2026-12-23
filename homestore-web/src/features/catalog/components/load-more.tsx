'use client';

import React from 'react';
import Link, { useLinkStatus } from 'next/link';
import { PRODUCTS_PER_PAGE } from '../model/product-filter';

function LoadMoreLabel({ next }: { next: number }) {
  const { pending } = useLinkStatus();
  return <>{pending ? 'Đang tải' : `Xem thêm ${next} món`}</>;
}

/** Là một link thật nên quay lại trang vẫn đúng chỗ đang xem, và máy tìm kiếm đi hết được danh sách. */
export function LoadMore({
  href,
  shown,
  total,
}: {
  href: string;
  shown: number;
  total: number;
}) {
  if (shown >= total) return null;

  return (
    <div className="mt-9 text-center">
      <p className="text-[var(--color-muted)]">
        Đang xem {shown} trên {total} món
      </p>
      <Link
        href={href}
        scroll={false}
        prefetch={false}
        className="mt-2.5 inline-flex min-h-[52px] w-full items-center justify-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] px-8 font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] sm:w-auto"
      >
        <LoadMoreLabel next={Math.min(PRODUCTS_PER_PAGE, total - shown)} />
      </Link>
    </div>
  );
}
