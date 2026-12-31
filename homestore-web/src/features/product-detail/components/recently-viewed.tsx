'use client';

import React, { useEffect, useState } from 'react';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';
import { useCart } from '@/features/cart/context/cart-context';
import {
  loadProducts,
  readViewed,
  rememberViewed,
  suggestFrom,
} from '../data/viewed-goods';
import { recordSearchOpen } from '@/features/catalog/data/search-metrics';
import { countView } from '@/lib/count-view';
import { ProductRow } from './product-row';

const SHOWN = 4;

/** Các món khách vừa xem, lưu trên máy khách, không cần tài khoản. */
export function RecentlyViewed({ currentSlug, fromSearch = false }: { currentSlug: string; fromSearch?: boolean }) {
  const [products, setProducts] = useState<PublicProductSummary[]>([]);

  useEffect(() => {
    let isCurrent = true;
    const others = readViewed().filter((slug) => slug !== currentSlug);
    rememberViewed(currentSlug);
    countView('products', currentSlug, fromSearch);
    if (fromSearch) recordSearchOpen(currentSlug);

    loadProducts(others.slice(0, SHOWN)).then((loaded) => {
      if (isCurrent) setProducts(loaded);
    });
    return () => {
      isCurrent = false;
    };
  }, [currentSlug, fromSearch]);

  return <ProductRow title="Vừa xem" products={products} />;
}

/** Trang chủ của khách quay lại: món gợi ý theo những món đã xem, rồi các món đã xem. Khách mới thì không có gì. */
export function ForReturningCustomer() {
  const [rows, setRows] = useState<{
    suggested: PublicProductSummary[];
    viewed: PublicProductSummary[];
  }>({ suggested: [], viewed: [] });

  useEffect(() => {
    let isCurrent = true;
    const slugs = readViewed();
    if (slugs.length === 0) return;

    Promise.all([
      suggestFrom(slugs, SHOWN),
      loadProducts(slugs.slice(0, SHOWN)),
    ]).then(([suggested, viewed]) => {
      if (isCurrent) setRows({ suggested, viewed });
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  if (rows.suggested.length === 0 && rows.viewed.length === 0) return null;
  return (
    <div className="*:first:mt-0">
      <ProductRow title="Có thể nhà mình cần" products={rows.suggested} />
      <ProductRow title="Vừa xem" products={rows.viewed} />
    </div>
  );
}

export function FromCart({ currentSlug }: { currentSlug: string }) {
  const { cart } = useCart();
  const sources = [
    ...new Set(
      cart?.items.map(({ productSlug }) => productSlug).filter(Boolean) ?? []
    ),
  ];
  const query = JSON.stringify(sources);
  const [matches, setMatches] = useState<{
    query: string;
    items: PublicProductSummary[];
  } | null>(null);

  useEffect(() => {
    const slugs: string[] = JSON.parse(query);
    if (slugs.length === 0) return;
    let live = true;
    const excluded = new Set([...slugs, currentSlug]);
    suggestFrom(slugs.slice(0, 8), 10).then((items) => {
      if (live)
        setMatches({
          query,
          items: items
            .filter(({ slug, inStock }) => !excluded.has(slug) && inStock)
            .slice(0, SHOWN),
        });
    });
    return () => {
      live = false;
    };
  }, [currentSlug, query]);

  return (
    <ProductRow
      title="Gợi ý theo giỏ hàng"
      products={matches?.query === query ? matches.items : []}
    />
  );
}
