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

/** Chọn một món đang bán. */
export function GoodsFinder({
  id,
  chosen,
  invalid,
  onChoose,
}: {
  id: string;
  chosen: { id: number; name: string } | null;
  invalid: boolean;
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
              onClick={() => onChoose({ id: row.id, name: row.name })}
              className={`flex w-full items-center gap-3 rounded-[var(--radius-control)] text-left text-[17px] font-medium hover:bg-[var(--color-surface-subtle)] ${focusRing}`}
            >
              <GoodsThumb imageUrl={row.imageUrl} name={row.name} />
              <span className="min-w-0 break-words">{row.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
