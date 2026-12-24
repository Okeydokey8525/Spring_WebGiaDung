'use client';

import React, { useEffect, useState } from 'react';
import { GoodsThumb } from '@/features/admin/goods/components/goods-thumb';
import {
  focusRing,
  inputBox,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import {
  fetchGoods,
  type GoodsRow,
} from '@/features/admin/goods/data/goods-api';

const ROWS = 5;

const NOTHING: ReadonlySet<number> = new Set();

/** Chọn một món đang bán. Món có mã trong `taken` đã chọn rồi nên không bấm được nữa. */
export function GoodsFinder({
  id,
  chosen,
  invalid,
  taken = NOTHING,
  onChoose,
}: {
  id: string;
  chosen: { id: number; name: string } | null;
  invalid: boolean;
  taken?: ReadonlySet<number>;
  onChoose: (goods: { id: number; name: string } | null) => void;
}) {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<GoodsRow[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (chosen) return;
    let isCurrent = true;
    const timer = window.setTimeout(
      () =>
        fetchGoods('selling', query.trim(), 0, ROWS)
          .then(({ items }) => {
            if (!isCurrent) return;
            setFound(items);
            setError('');
          })
          .catch(
            () => isCurrent && setError('Chưa tìm được. Gõ lại giúp shop.')
          ),
      query ? 350 : 0
    );
    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [query, chosen]);

  if (chosen)
    return (
      <div className="flex items-center justify-between gap-3 rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] py-2 pl-4 pr-2">
        <p className="min-w-0 break-words font-bold">{chosen.name}</p>
        <button
          type="button"
          onClick={() => onChoose(null)}
          className={`${outlineButton} shrink-0 bg-white`}
        >
          Đổi món
        </button>
      </div>
    );

  return (
    <div>
      <input
        id={id}
        type="search"
        aria-label="Tìm món"
        placeholder="Gõ tên món"
        autoComplete="off"
        value={query}
        aria-invalid={invalid || undefined}
        onChange={(event) => setQuery(event.target.value)}
        // Enter ở ô này là tìm món, không phải đăng banner.
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault();
        }}
        className={inputBox}
      />
      <p role="status" className="mt-1.5 empty:hidden">
        {error ||
          (found?.length === 0 &&
            (query.trim()
              ? `Không có món đang bán nào khớp “${query.trim()}”.`
              : 'Shop chưa có món nào đang bán.'))}
      </p>
      <ul>
        {found?.map((row) => (
          <li
            key={row.id}
            className="border-b-2 border-[var(--color-brand-soft)] py-2"
          >
            <button
              type="button"
              disabled={taken.has(row.id)}
              onClick={() => onChoose({ id: row.id, name: row.name })}
              className={`flex w-full items-center gap-3 rounded-[var(--radius-control)] text-left text-[17px] font-medium hover:bg-[var(--color-surface-subtle)] disabled:bg-white ${focusRing}`}
            >
              <GoodsThumb imageUrl={row.imageUrl} name={row.name} />
              <span className="min-w-0 break-words">
                {row.name}
                {taken.has(row.id) && (
                  <span className="block text-[15px] text-[var(--color-muted)]">
                    Đã chọn
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
