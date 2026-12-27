'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import {
  fetchChoices,
  fetchGoodsById,
  type Goods,
  type CategoryChoice,
  type GoodsChoice,
  updateGoods,
} from '../data/goods-api';
import { draftFrom } from '../model/goods-draft';
import { GoodsForm } from './goods-form';
import { LoadGate } from './load-gate';
import { focusRing, pageTitle } from './styles';

export function GoodsEdit({ id }: { id: number }) {
  const load = useCallback(async () => {
    const [goods, choices] = await Promise.all([
      fetchGoodsById(id),
      fetchChoices(),
    ]);
    return { goods, ...choices };
  }, [id]);

  return (
    <>
      <Link
        href="/admin/products"
        className={`inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-medium text-[var(--color-brand)] underline ${focusRing}`}
      >
        Danh sách hàng
      </Link>
      <LoadGate load={load}>{(data) => <Editor {...data} />}</LoadGate>
    </>
  );
}

function Editor({
  goods: loaded,
  categories,
  brands,
}: {
  goods: Goods;
  categories: CategoryChoice[];
  brands: GoodsChoice[];
}) {
  const [goods, setGoods] = useState(loaded);
  const [savedTimes, setSavedTimes] = useState(0);

  return (
    <>
      <h1 className={`${pageTitle} break-words`}>Sửa {goods.name}</h1>
      <div role="status">
        {savedTimes > 0 && (
          <p className="mt-3 flex max-w-2xl flex-wrap items-center gap-x-3 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] px-4 py-1 font-medium">
            <span className="py-2.5">Đã lưu.</span>
            {goods.onSale && (
              <Link
                href={`/products/${goods.slug}`}
                className={`inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-bold underline ${focusRing}`}
              >
                Xem trên web
              </Link>
            )}
          </p>
        )}
      </div>
      <div className="mt-5">
        <GoodsForm
          // Lưu xong thì dựng lại từ dữ liệu máy chủ: loại mới đã có mã, số lượng đã tính cả đơn vừa đặt.
          key={savedTimes}
          initial={draftFrom(goods)}
          categories={categories}
          brands={brands}
          isNew={false}
          onSave={(changes) => updateGoods(goods.id, changes)}
          onSaved={(saved) => {
            setGoods(saved);
            setSavedTimes((times) => times + 1);
            window.scrollTo({ top: 0 });
          }}
        />
      </div>
    </>
  );
}
