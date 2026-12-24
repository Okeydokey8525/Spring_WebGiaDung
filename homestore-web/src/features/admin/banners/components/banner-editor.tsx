'use client';

import React, { useCallback } from 'react';
import Link from 'next/link';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { focusRing, pageTitle } from '@/features/admin/goods/components/styles';
import { fetchChoices } from '@/features/admin/goods/data/goods-api';
import { fetchBanner } from '../data/banner-api';
import { BannerForm } from './banner-form';

/** Không có `id` là đăng banner mới. */
export function BannerEditor({ id }: { id?: number }) {
  const load = useCallback(async () => {
    const [{ categories }, banner] = await Promise.all([
      fetchChoices(),
      id ? fetchBanner(id) : undefined,
    ]);
    return { categories, banner };
  }, [id]);

  return (
    <>
      <Link
        href="/admin/banners"
        className={`inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-medium underline ${focusRing}`}
      >
        Danh sách banner
      </Link>
      <h1 className={pageTitle}>{id ? 'Sửa banner' : 'Đăng banner mới'}</h1>
      <div className="mt-5">
        <LoadGate load={load}>
          {({ categories, banner }) => (
            <BannerForm banner={banner} categories={categories} />
          )}
        </LoadGate>
      </div>
    </>
  );
}
