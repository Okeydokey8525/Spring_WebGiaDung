'use client';

import React, { useEffect, useState } from 'react';
import { GoodsFinder } from '@/features/admin/banners/components/goods-finder';
import { GoodsThumb } from '@/features/admin/goods/components/goods-thumb';
import {
  inputBox,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import type { GoodsChoice } from '@/features/admin/goods/data/goods-api';
import { AdminError } from '@/features/admin/request';
import {
  fetchGoodsToReduce,
  fetchSlowGoods,
  type PromotionGoods,
} from '../data/promotion-api';

/** Ba cách thêm món: hàng bán chậm máy tự tìm ra, tìm theo tên, hoặc lấy cả danh mục. */
export function GoodsAdder({
  categories,
  taken,
  invalid,
  onAdd,
}: {
  categories: GoodsChoice[];
  taken: ReadonlySet<number>;
  invalid: boolean;
  onAdd: (goods: PromotionGoods[]) => void;
}) {
  const [slow, setSlow] = useState<PromotionGoods[]>([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let isCurrent = true;
    // Không có gợi ý thì vẫn tự chọn món được, nên không cần báo lỗi.
    fetchSlowGoods()
      .then((goods) => isCurrent && setSlow(goods))
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, []);

  const add = async (by: Parameters<typeof fetchGoodsToReduce>[0]) => {
    setMessage('');
    try {
      const goods = await fetchGoodsToReduce(by);
      const fresh = goods.filter(({ productId }) => !taken.has(productId));
      onAdd(fresh);
      setMessage(
        goods.length === 0
          ? 'Chỗ này chưa có món nào có giá để giảm.'
          : fresh.length === 0
            ? 'Các món này đã có trong đợt giảm.'
            : `Đã thêm ${fresh.length} món.`
      );
    } catch (cause) {
      setMessage(
        cause instanceof AdminError
          ? cause.message
          : 'Chưa thêm được. Bấm lại giúp shop.'
      );
    }
  };

  const suggestions = slow.filter(({ productId }) => !taken.has(productId));

  return (
    <div className="grid gap-5">
      {suggestions.length > 0 && (
        <section className="rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] p-4">
          <h3 className="font-bold">Hàng đang bán chậm, nên giảm giá</h3>
          <ul>
            {suggestions.map((goods) => (
              <li
                key={goods.productId}
                className="flex items-center gap-3 border-b-2 border-white py-2.5"
              >
                <GoodsThumb imageUrl={goods.imageUrl} name={goods.name} />
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-medium leading-snug">
                    {goods.name}
                  </span>
                  <span className="block text-[15px] text-[var(--color-muted)]">
                    Còn{' '}
                    {goods.kinds.reduce((sum, kind) => sum + kind.quantity, 0)},{' '}
                    {goods.soldLastMonth > 0
                      ? `30 ngày qua bán ${goods.soldLastMonth}`
                      : '30 ngày qua chưa bán được'}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`Thêm ${goods.name}`}
                  onClick={() => onAdd([goods])}
                  className={`${outlineButton} shrink-0 bg-white`}
                >
                  Thêm
                </button>
              </li>
            ))}
          </ul>
          {suggestions.length > 1 && (
            <button
              type="button"
              onClick={() => onAdd(suggestions)}
              className={`${outlineButton} mt-3 w-full bg-white sm:w-auto`}
            >
              Thêm cả {suggestions.length} món
            </button>
          )}
        </section>
      )}

      <div>
        <label htmlFor="giam-mon" className="mb-1.5 block font-bold">
          Tìm món để giảm
        </label>
        <GoodsFinder
          id="giam-mon"
          chosen={null}
          invalid={invalid}
          taken={taken}
          onChoose={(goods) => goods && add({ productId: goods.id })}
        />
      </div>

      <div>
        <label htmlFor="giam-danh-muc" className="mb-1.5 block font-bold">
          Hoặc thêm cả danh mục
        </label>
        <select
          id="giam-danh-muc"
          value=""
          onChange={(event) => add({ categoryId: Number(event.target.value) })}
          className={inputBox}
        >
          <option value="">Chọn danh mục</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <p role="status" className="mt-1.5 font-medium empty:hidden">
          {message}
        </p>
      </div>
    </div>
  );
}
