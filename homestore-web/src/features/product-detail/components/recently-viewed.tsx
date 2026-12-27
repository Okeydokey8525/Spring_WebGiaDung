'use client';

import React, { useEffect, useState } from 'react';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';
import {
  loadProducts,
  readViewed,
  rememberViewed,
  suggestFrom,
} from '../data/viewed-goods';
import { countView } from '@/lib/count-view';
import { ProductRow } from './product-row';

const SHOWN = 4;

/** Các món khách vừa xem, lưu trên máy khách, không cần tài khoản. */
export function RecentlyViewed({ currentSlug }: { currentSlug: string }) {
  const [products, setProducts] = useState<PublicProductSummary[]>([]);

  useEffect(() => {
    let isCurrent = true;
    const others = readViewed().filter((slug) => slug !== currentSlug);
    rememberViewed(currentSlug);
    countView('products', currentSlug);

    loadProducts(others.slice(0, SHOWN)).then((loaded) => {
      if (isCurrent) setProducts(loaded);
    });
    return () => {
      isCurrent = false;
    };
  }, [currentSlug]);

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
