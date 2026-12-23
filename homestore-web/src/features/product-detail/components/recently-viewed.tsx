'use client';

import React, { useEffect, useState } from 'react';
import type {
  PublicProductDetail,
  PublicProductSummary,
} from '@/features/catalog/model/public-product';
import { ProductRow } from './product-row';

const STORAGE_KEY = 'gia-dung-tram-anh:vua-xem';
const SHOWN = 4;

function readSlugs(): string[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? '[]'
    );
    return Array.isArray(saved)
      ? saved.filter((slug) => typeof slug === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveSlugs(slugs: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs));
  } catch {
    // Trình duyệt chặn lưu thì chỉ mất khối "Vừa xem".
  }
}

/** Máy khách chỉ giữ đường dẫn; tên, giá, còn hàng luôn hỏi lại nên không bao giờ cũ. */
async function loadProduct(slug: string): Promise<PublicProductSummary | null> {
  try {
    const response = await fetch(
      `/api/backend/v1/products/${encodeURIComponent(slug)}`
    );
    if (!response.ok) return null;
    const { media, variants, ...product } =
      (await response.json()) as PublicProductDetail;
    return {
      ...product,
      thumbnail: media?.find((item) => item.isPrimary) ?? media?.[0],
      hasVariants: (variants?.length ?? 0) > 1,
    };
  } catch {
    return null;
  }
}

/** Các món khách vừa xem, lưu trên máy khách, không cần tài khoản. */
export function RecentlyViewed({ currentSlug }: { currentSlug: string }) {
  const [products, setProducts] = useState<PublicProductSummary[]>([]);

  useEffect(() => {
    let isCurrent = true;
    const others = readSlugs()
      .filter((slug) => slug !== currentSlug)
      .slice(0, SHOWN);
    saveSlugs([currentSlug, ...others]);

    Promise.all(others.map(loadProduct)).then((loaded) => {
      if (isCurrent) setProducts(loaded.filter((product) => product !== null));
    });
    return () => {
      isCurrent = false;
    };
  }, [currentSlug]);

  return <ProductRow title="Vừa xem" products={products} />;
}
