'use client';

import { recordResults } from '@/features/catalog/data/search-metrics';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import type {
  PublicProductPage,
  PublicProductSummary,
} from '@/features/catalog/model/public-product';
import { readingNote } from '@/features/catalog/model/search-reading';
import { WishlistButton } from '@/features/wishlist/components/wishlist-button';
import { useWishlist } from '@/features/wishlist/context/wishlist-context';
import { formatPriceRange } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';
import { SearchIcon } from './site-icons';

const MAX_SUGGESTIONS = 6;

const TYPING_PAUSE_MS = 200;
const HISTORY_KEY = 'homestore_search_history';
const HISTORY_LIMIT = 8;
const TRENDING_REFRESH_MS = 5 * 60 * 1000;

function searchHistory(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
    return Array.isArray(saved)
      ? saved.filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
          .slice(0, HISTORY_LIMIT)
      : [];
  } catch {
    return [];
  }
}

interface Suggestions {
  items: PublicProductSummary[];
  note: string;
}

interface TrendingProducts {
  items: PublicProductSummary[];
  ranked: boolean;
}

async function findProducts(query: string, signal: AbortSignal): Promise<Suggestions> {
  const response = await fetch(
    `/api/backend/v1/products?size=${MAX_SUGGESTIONS}&q=${encodeURIComponent(query)}`,
    { headers: { Accept: 'application/json' }, signal }
  );
  if (!response.ok) throw new Error('Không tải được gợi ý');
  const { items, reading } = (await response.json()) as PublicProductPage;
  return { items, note: readingNote(reading) };
}

export function SearchAutocomplete() {
  const router = useRouter();
  const { itemCount } = useWishlist();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestions | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [trending, setTrending] = useState<TrendingProducts | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastTrendingLoad = useRef(0);

  const trimmed = query.trim();
  const hotIds = new Set(trending?.ranked ? trending.items.map(({ id }) => id) : []);

  useEffect(() => {
    if (!isOpen || Date.now() - lastTrendingLoad.current < TRENDING_REFRESH_MS) return;
    const request = new AbortController();
    fetch('/api/backend/v1/search/trending', { signal: request.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const data = (await response.json()) as TrendingProducts;
        if (request.signal.aborted) return;
        lastTrendingLoad.current = Date.now();
        setTrending(data);
      })
      .catch(() => {});
    return () => request.abort();
  }, [isOpen]);

  // Chờ khách ngừng gõ một chút rồi mới hỏi server; gõ tiếp thì bỏ lượt hỏi cũ.
  useEffect(() => {
    if (!trimmed) return;
    const request = new AbortController();
    const timer = window.setTimeout(() => {
      findProducts(trimmed, request.signal)
        .then(setSuggestions)
        .catch(() => {
          // Không có gợi ý thì khách vẫn bấm tìm được như thường.
          if (!request.signal.aborted) setSuggestions(null);
        });
    }, TYPING_PAUSE_MS);
    return () => {
      window.clearTimeout(timer);
      request.abort();
    };
  }, [trimmed]);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  const resultsHref = `/products?q=${encodeURIComponent(trimmed)}`;

  const saveHistory = (entries: string[]) => {
    setHistory(entries);
    try {
      if (entries.length) localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
      else localStorage.removeItem(HISTORY_KEY);
    } catch {
      // Search still works with storage blocked.
    }
  };

  const rememberSearch = (value: string) => {
    const entry = value.trim().replace(/\s+/g, ' ').slice(0, 100);
    if (!entry) return;
    saveHistory([
      entry,
      ...searchHistory().filter((previous) =>
        previous.localeCompare(entry, 'vi', { sensitivity: 'accent' }) !== 0
      ),
    ].slice(0, HISTORY_LIMIT));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!trimmed) return;
    rememberSearch(trimmed);
    setIsOpen(false);
    router.push(resultsHref);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full text-[var(--color-primary)]"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setIsOpen(false);
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
        }
      }}
    >
      <form action="/products" onSubmit={handleSubmit} role="search" className="relative">
        <label htmlFor="site-search" className="sr-only">
          Tìm món cần mua
        </label>
        <input
          id="site-search"
          type="search"
          name="q"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
            if (event.target.value.trim() !== trimmed) setSuggestions(null);
          }}
          onFocus={() => {
            setHistory(searchHistory());
            setIsOpen(true);
          }}
          placeholder="Tìm chăn, tất, chảo dưới 200k"
          autoComplete="off"
          enterKeyHint="search"
          className="h-[50px] w-full rounded-[var(--radius-control)] border-0 bg-white pl-4 pr-14 text-base outline-none placeholder:text-[var(--color-muted)] focus-visible:ring-3 focus-visible:ring-[var(--color-sun)]"
        />
        <button
          type="submit"
          aria-label="Tìm"
          className="absolute right-0.5 top-0.5 inline-flex h-[46px] w-[46px] items-center justify-center rounded-[var(--radius-control)] text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]"
        >
          <SearchIcon aria-hidden="true" width={23} height={23} />
        </button>
      </form>

      {isOpen && !trimmed && (history.length > 0 || Boolean(trending?.items.length) || itemCount > 0) && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 max-h-[60dvh] overflow-y-auto rounded-[var(--radius-surface)] bg-white p-3 shadow-[var(--shadow-elevated)]">
          {itemCount > 0 && (
            <Link
              href="/wishlist"
              onClick={() => setIsOpen(false)}
              className="flex min-h-11 items-center px-2 font-semibold underline"
            >
              Xem món đã lưu ({itemCount})
            </Link>
          )}
          {history.length > 0 && (
            <section aria-label="Lịch sử tìm kiếm">
              <div className="flex items-center justify-between gap-3 px-2">
                <p className="font-bold">Tìm gần đây</p>
                <button
                  type="button"
                  className="min-h-11 px-2 text-sm underline"
                  onClick={() => saveHistory([])}
                >
                  Xóa lịch sử
                </button>
              </div>
              <ul className="flex flex-wrap gap-1">
                {history.map((entry) => (
                  <li key={entry}>
                    <Link
                      href={`/products?q=${encodeURIComponent(entry)}`}
                      onClick={() => {
                        rememberSearch(entry);
                        setIsOpen(false);
                      }}
                      className="block min-h-11 break-words rounded-md px-2 py-2 hover:bg-[var(--color-brand-soft)]"
                    >
                      {entry}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {trending && trending.items.length > 0 && (
            <section
              aria-label={trending.ranked ? 'Đang được quan tâm' : 'Khám phá sản phẩm'}
              className={history.length || itemCount > 0 ? 'mt-2 border-t border-[var(--color-border)] pt-2' : undefined}
            >
              <p className="px-2 font-bold">{trending.ranked ? 'Đang được quan tâm' : 'Khám phá sản phẩm'}</p>
              {trending.ranked && (
                <p className="px-2 text-sm text-[var(--color-muted)]">Theo lượt mở sản phẩm trong 7 ngày qua</p>
              )}
              <ul>
                {trending.items.map((product) => (
                  <SuggestionRow
                    key={product.id}
                    product={product}
                    hot={trending.ranked}
                    onOpen={() => setIsOpen(false)}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {isOpen && trimmed && suggestions && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-[var(--radius-surface)] bg-white shadow-[var(--shadow-elevated)] lg:min-w-[380px]">
          {suggestions.items.length === 0 ? (
            <p className="p-4">
              Chưa thấy món nào khớp “{trimmed}”. Thử gõ ngắn hơn, ví dụ “chăn”.
            </p>
          ) : (
            <>
              {suggestions.note && (
                <p className="px-4 pt-3 text-[15px]">{suggestions.note}</p>
              )}
              <ul className="max-h-[60dvh] overflow-y-auto p-2">
                {suggestions.items.map((product) => (
                  <SuggestionRow
                    key={product.id}
                    product={product}
                    hot={hotIds.has(product.id)}
                    fromSearch
                    onOpen={() => {
                      rememberSearch(trimmed);
                      recordResults(trimmed, [product.slug], true);
                      setIsOpen(false);
                      setQuery('');
                    }}
                  />
                ))}
              </ul>
              <Link
                href={resultsHref}
                onClick={() => {
                  rememberSearch(trimmed);
                  setIsOpen(false);
                }}
                className="flex min-h-12 items-center justify-center bg-[var(--color-brand-soft)] px-4 font-bold text-[var(--color-brand-hover)] hover:underline focus:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-[var(--color-focus-ring)]"
              >
                Xem hết kết quả
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function SuggestionRow({ product, hot, fromSearch, onOpen }: {
  product: PublicProductSummary;
  hot: boolean;
  fromSearch?: boolean;
  onOpen: () => void;
}) {
  return (
    <li className="flex min-w-0 items-center gap-1">
      <Link
        href={`/products/${product.slug}${fromSearch ? '?from=search' : ''}`}
        onClick={onOpen}
        className="grid min-w-0 flex-1 grid-cols-[40px_minmax(0,1fr)] items-center gap-2 rounded-[var(--radius-control)] p-2 hover:bg-[var(--color-brand-soft)] focus:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-[var(--color-focus-ring)] sm:grid-cols-[48px_minmax(0,1fr)]"
      >
        <span className="grid aspect-square place-items-center overflow-hidden rounded-[var(--radius-control)] bg-[var(--color-brand-soft)]">
          {product.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={pictureAt(product.thumbnail.url, 200)} alt="" className="h-full w-full object-cover" />
          ) : (
            <GoodsArt name={pickGoodsArt(product.name, product.category?.name)} className="h-3/4 w-3/4" />
          )}
        </span>
        <span className="min-w-0">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-medium">{product.name}</span>
            {hot && <span className="shrink-0 rounded bg-[var(--color-accent-warm)] px-1.5 text-xs font-bold text-[var(--color-price)]">Hot</span>}
          </span>
          <span className="font-editorial text-lg font-bold text-[var(--color-price)]">
            {formatPriceRange(product.priceRange)}
          </span>
        </span>
      </Link>
      <WishlistButton
        size="lg"
        className="shrink-0"
        item={{
          id: product.id,
          slug: product.slug,
          name: product.name,
          thumbnailUrl: product.thumbnail?.url,
          priceRange: product.priceRange,
          inStock: product.inStock,
          categoryName: product.category?.name,
        }}
      />
    </li>
  );
}
