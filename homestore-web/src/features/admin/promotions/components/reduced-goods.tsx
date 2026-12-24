'use client';

import React from 'react';
import { PriceField } from '@/features/admin/goods/components/fields';
import { GoodsThumb } from '@/features/admin/goods/components/goods-thumb';
import { focusRing } from '@/features/admin/goods/components/styles';
import { formatVND } from '@/lib/format-currency';
import type { PromotionGoods } from '../data/promotion-api';
import { percentOff, priceFieldId } from '../model/promotion-draft';

function priceHint(price: number, typed: string | undefined): string {
  const reduced = Number(typed);
  if (!reduced || reduced >= price) return `Giá thường ${formatVND(price)}`;
  const percent = percentOff(price, reduced);
  return percent > 50
    ? `Giảm ${percent}% từ ${formatVND(price)}, hơn một nửa. Xem lại có gõ thiếu số không.`
    : `Giảm ${percent}% từ ${formatVND(price)}`;
}

export function ReducedGoods({
  goods,
  prices,
  errors,
  onPrice,
  onRemove,
}: {
  goods: PromotionGoods[];
  prices: Record<string, string>;
  errors: Record<string, string>;
  onPrice: (variantId: number, digits: string) => void;
  onRemove: (productId: number) => void;
}) {
  return (
    <ul>
      {goods.map(({ productId, name, imageUrl, kinds }) => (
        <li
          key={productId}
          className="border-b-2 border-[var(--color-brand-soft)] py-4"
        >
          <div className="flex items-center gap-3">
            <GoodsThumb imageUrl={imageUrl} name={name} />
            <p className="min-w-0 flex-1 break-words text-[17px] font-bold leading-snug">
              {name}
            </p>
            <button
              type="button"
              aria-label={`Bỏ ${name} khỏi đợt giảm`}
              onClick={() => onRemove(productId)}
              className={`min-h-12 shrink-0 rounded-[var(--radius-control)] px-3 font-medium text-[var(--color-price)] underline ${focusRing}`}
            >
              Bỏ
            </button>
          </div>
          <div className="mt-3 grid items-start gap-x-3 gap-y-4 sm:grid-cols-2">
            {kinds.map(({ variantId, title, price }) => (
              <PriceField
                key={variantId}
                id={priceFieldId(variantId)}
                label={
                  kinds.length > 1 ? `Giá giảm, loại ${title}` : 'Giá giảm'
                }
                value={prices[variantId] ?? ''}
                error={errors[priceFieldId(variantId)]}
                hint={priceHint(price, prices[variantId])}
                onChange={(digits) => onPrice(variantId, digits)}
              />
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
