'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import type {
  PublicProductPage,
  PublicProductSummary,
} from '@/features/catalog/model/public-product';
import { readingNote } from '@/features/catalog/model/search-reading';
import { formatPriceRange } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';
import { SearchIcon } from './site-icons';

const MAX_SUGGESTIONS = 6;

const TYPING_PAUSE_MS = 200;

interface Suggestions {
  items: PublicProductSummary[];
  note: string;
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
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestions | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim();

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

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!trimmed) return;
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
            if (!event.target.value.trim()) setSuggestions(null);
          }}
          onFocus={() => setIsOpen(true)}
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
                  <li key={product.id}>
                    <Link
                      href={`/products/${product.slug}`}
                      onClick={() => {
                        setIsOpen(false);
                        setQuery('');
                      }}
                      className="grid grid-cols-[56px_1fr] items-center gap-3 rounded-[var(--radius-control)] p-2 hover:bg-[var(--color-brand-soft)] focus:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-[var(--color-focus-ring)]"
                    >
                      <span className="grid aspect-square place-items-center overflow-hidden rounded-[var(--radius-control)] bg-[var(--color-brand-soft)]">
                        {product.thumbnail ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={pictureAt(product.thumbnail.url, 200)}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <GoodsArt
                            name={pickGoodsArt(product.name, product.category?.name)}
                            className="h-3/4 w-3/4"
                          />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{product.name}</span>
                        <span className="font-editorial text-lg font-bold text-[var(--color-price)]">
                          {formatPriceRange(product.priceRange)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={resultsHref}
                onClick={() => setIsOpen(false)}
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
