'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { PublicProductPage, PublicProductSummary } from '@/features/catalog/model/public-product';
import { formatPriceRange } from '@/lib/format-currency';
import { SearchIcon } from './site-icons';

async function searchPublicProductsClient(query: string, limit = 6): Promise<PublicProductSummary[]> {
  try {
    const url = new URL('/api/backend/v1/products', window.location.origin);
    url.searchParams.set('page', '0');
    url.searchParams.set('size', '50');

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) return [];
    const data = (await response.json()) as PublicProductPage;
    const q = query.toLowerCase();
    const matches = data.items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.brand && item.brand.name.toLowerCase().includes(q)) ||
        (item.category && item.category.name.toLowerCase().includes(q))
    );

    return matches.slice(0, limit);
  } catch {
    return [];
  }
}

export function SearchAutocomplete() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicProductSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        const matches = await searchPublicProductsClient(query.trim(), 6);
        setResults(matches);
        setIsOpen(true);
      } catch {
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  // Handle click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setIsOpen(false);
    router.push(`/products?search=${encodeURIComponent(query.trim())}`);
  };

  const handleSelectProduct = () => {
    setIsOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} role="search" className="relative">
        <label htmlFor="site-search" className="sr-only">
          Tìm kiếm sản phẩm
        </label>
        <SearchIcon
          aria-hidden="true"
          width={18}
          height={18}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)]"
        />
        <input
          id="site-search"
          type="search"
          name="q"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim()) setIsOpen(true);
          }}
          onFocus={() => {
            if (query.trim() && results.length > 0) setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setIsOpen(false);
          }}
          placeholder="Tìm kiếm đồ gia dụng..."
          autoComplete="off"
          className="h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] py-2 pl-10 pr-11 text-sm text-[var(--color-primary)] outline-none placeholder:text-[var(--color-muted)] focus:border-[var(--color-brand)] focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
        />
        <button
          type="submit"
          aria-label="Tìm kiếm"
          className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[var(--radius-control)] text-[var(--color-brand-hover)] transition-colors hover:bg-[var(--color-brand-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
        >
          <SearchIcon aria-hidden="true" width={17} height={17} />
        </button>
      </form>

      {/* Floating Suggestions Dropdown */}
      {isOpen && query.trim().length > 0 && (
        <div className="absolute left-0 top-full z-50 mt-2 w-full min-w-[320px] max-w-md rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-150">
          {isLoading ? (
            <div className="flex items-center justify-center py-6 text-xs text-slate-400">
              <div className="mr-2 h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
              Đang tìm kiếm...
            </div>
          ) : results.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              Không tìm thấy sản phẩm cho &ldquo;<strong>{query}</strong>&rdquo;
            </div>
          ) : (
            <div className="space-y-1">
              <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Gợi ý sản phẩm ({results.length})
              </div>

              <div className="max-h-80 overflow-y-auto space-y-1">
                {results.map((product) => (
                  <Link
                    key={product.id}
                    href={`/products/${product.slug}`}
                    onClick={handleSelectProduct}
                    className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-slate-50"
                  >
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                      {product.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.thumbnail.url}
                          alt={product.thumbnail.altText || product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-300 font-bold">
                          HS
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-slate-800">
                        {product.name}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {product.category && (
                          <span className="text-[10px] text-slate-400">
                            {product.category.name}
                          </span>
                        )}
                        {product.brand && (
                          <span className="text-[10px] font-semibold text-blue-600">
                            • {product.brand.name}
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-xs font-bold text-[var(--color-brand-hover)] mt-0.5">
                        {formatPriceRange(product.priceRange)}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              <Link
                href={`/products?search=${encodeURIComponent(query.trim())}`}
                onClick={handleSelectProduct}
                className="block border-t border-slate-100 px-3 py-2 text-center text-xs font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] rounded-b-xl transition-colors"
              >
                Xem tất cả kết quả cho &ldquo;{query}&rdquo; →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
