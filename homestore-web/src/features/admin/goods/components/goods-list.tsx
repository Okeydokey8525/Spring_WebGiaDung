'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import { formatVND } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';
import { cn } from '@/lib/utils/cn';
import { AdminError } from '@/features/admin/request';
import {
  fetchGoods,
  type GoodsPage,
  type GoodsRow,
  type GoodsTab,
  setGoodsOnSale,
} from '../data/goods-api';
import { Switch } from './fields';
import { errorBox, focusRing, inputBox, outlineButton } from './styles';

const PAGE_SIZE = 20;

const tabs: { key: GoodsTab; label: string; empty: string }[] = [
  { key: 'all', label: 'Tất cả', empty: 'Shop chưa có món nào.' },
  { key: 'selling', label: 'Đang bán', empty: 'Chưa có món nào đang bán.' },
  { key: 'low', label: 'Sắp hết', empty: 'Không có món nào sắp hết.' },
  { key: 'out', label: 'Hết hàng', empty: 'Không có món nào hết hàng.' },
  { key: 'hidden', label: 'Đang ẩn', empty: 'Không có món nào đang ẩn.' },
];

function listHref(tab: GoodsTab, query: string): string {
  const params = new URLSearchParams();
  if (tab !== 'all') params.set('tab', tab);
  if (query) params.set('q', query);
  return params.size > 0 ? `/admin/products?${params}` : '/admin/products';
}

function priceText({ minPrice, maxPrice }: GoodsRow): string {
  if (!minPrice) return 'Chưa có giá';
  return minPrice === maxPrice
    ? formatVND(minPrice)
    : `Từ ${formatVND(minPrice)}`;
}

function stockText(row: GoodsRow): string {
  if (row.soldOut) return 'Hết hàng';
  const left = `còn ${row.quantity.toLocaleString('vi-VN')}`;
  const kinds = row.kindCount > 1 ? `${row.kindCount} loại, ` : '';
  const text = kinds + left + (row.runningLow ? ', sắp hết' : '');
  return text[0].toUpperCase() + text.slice(1);
}

export function GoodsList({ tab, query }: { tab: GoodsTab; query: string }) {
  const router = useRouter();
  const [page, setPage] = useState<GoodsPage | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [changed, setChanged] = useState<GoodsRow | null>(null);
  const typing = useRef<number | undefined>(undefined);

  const showError = (cause: unknown) =>
    setError(
      cause instanceof AdminError ? cause.message : 'Chưa tải được danh sách.'
    );

  const load = useCallback(
    (size: number) => fetchGoods(tab, query, 0, size),
    [tab, query]
  );

  useEffect(() => {
    let isCurrent = true;
    load(PAGE_SIZE)
      .then((first) => isCurrent && setPage(first))
      .catch((cause) => isCurrent && showError(cause));
    return () => {
      isCurrent = false;
    };
  }, [load]);

  useEffect(() => () => window.clearTimeout(typing.current), []);

  const run = async (work: () => Promise<void>) => {
    setError('');
    setIsLoading(true);
    try {
      await work();
    } catch (cause) {
      showError(cause);
    }
    setIsLoading(false);
  };

  const showMore = () =>
    run(async () => {
      if (!page) return;
      const next = await fetchGoods(
        tab,
        query,
        Math.floor(page.items.length / PAGE_SIZE),
        PAGE_SIZE
      );
      const shown = new Set(page.items.map(({ id }) => id));
      setPage({
        ...next,
        items: [
          ...page.items,
          ...next.items.filter(({ id }) => !shown.has(id)),
        ],
      });
    });

  const changeOnSale = async (row: GoodsRow, onSale: boolean) => {
    setBusyId(row.id);
    await run(async () => {
      await setGoodsOnSale(row.id, onSale);
      setChanged({ ...row, onSale });
      const shown = page?.items.length ?? 0;
      // Tải lại đúng số dòng đang xem, làm tròn lên trang để "Xem thêm" không sót món.
      setPage(
        await load(Math.max(1, Math.ceil(shown / PAGE_SIZE)) * PAGE_SIZE)
      );
    });
    setBusyId(null);
  };

  return (
    <div className="mt-5">
      <input
        type="search"
        aria-label="Tìm món"
        placeholder="Tìm tên món"
        defaultValue={query}
        onChange={(event) => {
          const next = event.target.value.trim();
          window.clearTimeout(typing.current);
          typing.current = window.setTimeout(
            () => router.replace(listHref(tab, next), { scroll: false }),
            350
          );
        }}
        className={`${inputBox} max-w-xl`}
      />

      <nav
        aria-label="Lọc hàng"
        className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {tabs.map(({ key, label }) => (
          <Link
            key={key}
            href={listHref(key, query)}
            replace
            scroll={false}
            aria-current={key === tab ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[var(--radius-control)] px-3.5 font-bold',
              key === tab
                ? 'bg-[var(--color-brand)] text-white'
                : 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] hover:bg-[#cfe7c6]',
              focusRing
            )}
          >
            {label}
            {page && <span className="font-medium">{page.counts[key]}</span>}
          </Link>
        ))}
      </nav>

      <div role="status">
        {changed && (
          <p className="mt-3 flex flex-wrap items-center gap-x-3 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] px-4 py-1">
            <span className="py-2.5">
              {changed.onSale ? 'Đang bán lại' : 'Đã ẩn'} “{changed.name}”.
            </span>
            <button
              type="button"
              onClick={() => changeOnSale(changed, !changed.onSale)}
              className={`min-h-11 rounded-[var(--radius-control)] font-bold underline ${focusRing}`}
            >
              Hoàn lại
            </button>
          </p>
        )}
      </div>

      {error && (
        <div role="alert" className={`${errorBox} mt-3`}>
          {error}
          {!page && (
            <button
              type="button"
              onClick={() => run(async () => setPage(await load(PAGE_SIZE)))}
              className={`${outlineButton} mt-3 flex bg-white`}
            >
              Tải lại
            </button>
          )}
        </div>
      )}

      {!page && !error && (
        <p role="status" className="py-8 text-[var(--color-muted)]">
          Đang tải…
        </p>
      )}

      {page && page.items.length === 0 && (
        <p className="py-8 text-lg">
          {query
            ? `Không có món nào tên “${query}”.`
            : tabs.find(({ key }) => key === tab)?.empty}
        </p>
      )}

      {page && page.items.length > 0 && (
        <ul className="mt-2">
          {page.items.map((row) => (
            <li
              key={row.id}
              className="flex items-center gap-2 border-b-2 border-[var(--color-brand-soft)] py-2.5"
            >
              <Link
                href={`/admin/products/${row.id}`}
                className={`flex min-w-0 flex-1 items-center gap-3 rounded-[var(--radius-control)] lg:gap-5 ${focusRing}`}
              >
                <span
                  className={cn(
                    'grid h-[76px] w-[76px] shrink-0 place-items-center overflow-hidden rounded-[var(--radius-control)] bg-[var(--color-brand-soft)]',
                    !row.onSale && 'opacity-50'
                  )}
                >
                  {row.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pictureAt(row.imageUrl, 200)}
                      alt=""
                      loading="lazy"
                      width={76}
                      height={76}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <GoodsArt
                      name={pickGoodsArt(row.name, row.categoryName)}
                      className="h-14 w-14"
                    />
                  )}
                </span>
                <span className="grid min-w-0 flex-1 gap-0.5 lg:grid-cols-[1.6fr_1fr_1fr] lg:items-center lg:gap-4">
                  <span className="line-clamp-2 break-words text-[17px] font-medium leading-snug">
                    {row.name}
                  </span>
                  <span className="font-bold text-[var(--color-price)]">
                    {priceText(row)}
                  </span>
                  <span
                    className={cn(
                      'text-[15px]',
                      row.soldOut || row.runningLow
                        ? 'font-bold'
                        : 'text-[var(--color-muted)]'
                    )}
                  >
                    {stockText(row)}
                  </span>
                </span>
              </Link>
              <div className="grid justify-items-center">
                <Switch
                  checked={row.onSale}
                  label={`Bán ${row.name} trên web`}
                  busy={busyId === row.id}
                  onChange={(onSale) => changeOnSale(row, onSale)}
                />
                <span aria-hidden="true" className="text-sm leading-none">
                  {row.onSale ? 'Đang bán' : 'Đang ẩn'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {page && page.items.length < page.total && (
        <button
          type="button"
          aria-disabled={isLoading}
          onClick={() => !isLoading && showMore()}
          className={`${outlineButton} mt-5 w-full sm:w-auto`}
        >
          Xem thêm {Math.min(PAGE_SIZE, page.total - page.items.length)} món
        </button>
      )}
    </div>
  );
}
