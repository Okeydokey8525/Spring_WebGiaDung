import React from 'react';
import Link from 'next/link';
import { GoodsRail } from '@/components/home/goods-rail';
import { GoodsCard } from '@/features/catalog/components/goods-card';
import { DISCOUNTS_HREF } from '@/features/catalog/model/product-filter';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';
import { type RunningPromotion, timeLeft } from '../model/promotion';

/**
 * Khu giảm giá đầu trang chủ: từ 4 món thì là hàng chạy có nút trái phải, ít hơn thì xếp cố định. Chỉ mang tên và hạn của đợt giảm khi mọi món đang hiện đều thuộc đợt đó;
 * có món giảm lâu dài hoặc nhiều đợt cùng chạy thì hạn của từng món nằm dưới giá món ấy.
 */
export function SaleSection({
  goods,
  promotions,
}: {
  goods: PublicProductSummary[];
  promotions: RunningPromotion[];
}) {
  if (goods.length === 0) return null;
  const isFew = goods.length <= 3;
  const cards = goods.map((product, index) => (
    <GoodsCard
      key={product.id}
      product={product}
      position={index}
      headingLevel="h3"
      isWide={isFew}
    />
  ));
  const only = promotions.length === 1 ? promotions[0] : undefined;
  const promotion =
    only &&
    goods.every(({ priceRange }) => priceRange?.discountEndsOn === only.endsOn)
      ? only
      : undefined;

  return (
    <section aria-labelledby="khu-giam-gia">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[var(--radius-surface)] bg-[var(--color-price)] px-4 py-4 text-white lg:px-7 lg:py-5">
        <div className="min-w-0">
          <h2
            id="khu-giam-gia"
            className="text-balance break-words font-editorial text-[34px] font-extrabold leading-[1.05] lg:text-[50px]"
          >
            {promotion?.name ?? 'Đang giảm giá'}
          </h2>
          {promotion && (
            <p className="mt-1 text-lg font-bold text-[var(--color-sun)]">
              {timeLeft(promotion.endsOn)}
            </p>
          )}
        </div>
        {isFew && (
          <Link
            href={DISCOUNTS_HREF}
            className="inline-flex min-h-12 items-center rounded-[var(--radius-control)] bg-[var(--color-sun)] px-5 font-bold text-[var(--color-brand-hover)] hover:bg-[#ffc71f] focus:outline-none focus-visible:ring-3 focus-visible:ring-white"
          >
            Xem tất cả
          </Link>
        )}
      </div>

      {isFew ? (
        <ul className="-mx-4 mt-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:gap-4">
          {cards.map((card) => (
            <li
              key={card.key}
              className="w-[47%] shrink-0 max-[379px]:w-[49%] snap-start md:w-auto"
            >
              {card}
            </li>
          ))}
        </ul>
      ) : (
        <GoodsRail label="Hàng đang giảm giá" allHref={DISCOUNTS_HREF}>
          {cards}
        </GoodsRail>
      )}
    </section>
  );
}
