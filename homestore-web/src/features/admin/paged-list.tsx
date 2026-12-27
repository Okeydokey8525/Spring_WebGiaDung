import React from 'react';
import {
  errorBox,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import type { usePagedList } from './use-paged-list';

/** Khung chung của danh sách tải từng trang: đang tải, lỗi, trống và nút "Xem thêm". */
export function PagedList<T>({
  paged: { list, error, isLoading, showMore, reload },
  empty,
  unit,
  children,
}: {
  paged: ReturnType<typeof usePagedList<T>>;
  empty: string;
  unit: string;
  children: (item: T) => React.ReactNode;
}) {
  return (
    <>
      {error && (
        <div role="alert" className={`${errorBox} mt-3`}>
          {error}
          <button
            type="button"
            onClick={reload}
            className={`${outlineButton} mt-3 flex bg-white`}
          >
            Tải lại
          </button>
        </div>
      )}
      {!list && !error && (
        <p role="status" className="py-8 text-[var(--color-muted)]">
          Đang tải…
        </p>
      )}
      {list && (
        <p role="status" className="mt-4 text-[var(--color-muted)]">
          {list.total === 0
            ? empty
            : `${list.total.toLocaleString('vi-VN')} ${unit}`}
        </p>
      )}
      {list && <ul>{list.items.map(children)}</ul>}
      {list && list.items.length < list.total && (
        <button
          type="button"
          aria-disabled={isLoading}
          onClick={showMore}
          className={`${outlineButton} mt-5 w-full sm:w-auto`}
        >
          {isLoading ? 'Đang tải…' : 'Xem thêm'}
        </button>
      )}
    </>
  );
}
