'use client';

import React, { useCallback } from 'react';
import Link from 'next/link';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { focusRing, pageTitle } from '@/features/admin/goods/components/styles';
import { fetchChoices } from '@/features/admin/goods/data/goods-api';
import { fetchPromotion } from '../data/promotion-api';
import { PromotionForm } from './promotion-form';

/** Không có `id` là tạo đợt mới. */
export function PromotionEditor({ id }: { id?: number }) {
  const load = useCallback(async () => {
    const [{ categories }, promotion] = await Promise.all([
      fetchChoices(),
      id ? fetchPromotion(id) : undefined,
    ]);
    return { categories, promotion };
  }, [id]);

  return (
    <>
      <Link
        href="/admin/promotions"
        className={`inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-medium underline ${focusRing}`}
      >
        Danh sách giảm giá
      </Link>
      <h1 className={pageTitle}>
        {id ? 'Sửa đợt giảm giá' : 'Tạo đợt giảm giá'}
      </h1>
      <div className="mt-5">
        <LoadGate load={load}>
          {({ categories, promotion }) => (
            <PromotionForm promotion={promotion} categories={categories} />
          )}
        </LoadGate>
      </div>
    </>
  );
}
