'use client';

import React from 'react';
import Link from 'next/link';
import { GoodsThumb } from '@/features/admin/goods/components/goods-thumb';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { focusRing } from '@/features/admin/goods/components/styles';
import {
  fetchPromotions,
  type Promotion,
  type PromotionStatus,
} from '../data/promotion-api';
import { biggestPercent, promotionTime } from '../model/promotion-draft';
import { FacebookPost } from './facebook-post';

const groups: { status: PromotionStatus; title: string }[] = [
  { status: 'RUNNING', title: 'Đang giảm' },
  { status: 'COMING', title: 'Sắp giảm' },
  { status: 'ENDED', title: 'Đã hết ngày' },
];

export function PromotionList() {
  return (
    <LoadGate load={fetchPromotions}>
      {(promotions) =>
        promotions.length === 0 ? (
          <p className="max-w-2xl py-6 text-lg">
            Chưa có đợt giảm giá nào. Tạo một đợt thì trang chủ có thêm khu giảm
            giá, hết ngày giá tự về như cũ.
          </p>
        ) : (
          groups.map(({ status, title }) => {
            const rows = promotions.filter((row) => row.status === status);
            if (rows.length === 0) return null;
            return (
              <section key={status} className="mt-7 max-w-3xl">
                <h2 className="font-editorial text-2xl font-extrabold text-[var(--color-brand)]">
                  {title}
                </h2>
                <ul>
                  {rows.map((promotion) => (
                    <Row key={promotion.id} promotion={promotion} />
                  ))}
                </ul>
              </section>
            );
          })
        )
      }
    </LoadGate>
  );
}

function Row({ promotion }: { promotion: Promotion }) {
  const { id, name, goods, startsOn, endsOn, status } = promotion;
  const percent = biggestPercent(promotion);

  return (
    <li className="border-b-2 border-[var(--color-brand-soft)] py-4">
      <Link
        href={`/admin/promotions/${id}`}
        className={`flex items-center gap-3.5 rounded-[var(--radius-control)] ${focusRing}`}
      >
        {goods[0] && (
          <GoodsThumb imageUrl={goods[0].imageUrl} name={goods[0].name} />
        )}
        <span className="min-w-0 flex-1">
          <span className="block break-words text-lg font-bold leading-snug">
            {name}
          </span>
          <span className="block">{promotionTime(startsOn, endsOn)}</span>
          <span className="block text-[15px] text-[var(--color-muted)]">
            {goods.length} món
            {percent > 0 && `, giảm nhiều nhất ${percent}%`}
          </span>
          {status === 'ENDED' && (
            <span className="block text-[15px] font-bold text-[var(--color-brand)] underline">
              Đổi ngày để chạy lại
            </span>
          )}
        </span>
      </Link>
      {status !== 'ENDED' && <FacebookPost promotion={promotion} />}
    </li>
  );
}
