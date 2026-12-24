import React from 'react';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import type { PublicCategoryTreeItem } from '../model/public-product';
import { cn } from '@/lib/utils/cn';

/** Đầu trang danh sách: lặp lại ô mà khách vừa bấm ở trang chủ, cùng màu, cùng hình. */
export function CatalogBanner({
  title,
  category,
  isSeasonal = false,
  isSale = false,
}: {
  title: string;
  category?: PublicCategoryTreeItem;
  isSeasonal?: boolean;
  isSale?: boolean;
}) {
  return (
    <div
      className={cn(
        'relative flex min-h-[118px] items-center overflow-hidden rounded-[var(--radius-surface)] py-4 pl-4 pr-[124px] lg:min-h-[168px] lg:pl-8 lg:pr-[260px]',
        isSale
          ? 'bg-[var(--color-price)] text-white'
          : isSeasonal
            ? 'bg-[var(--color-sun)] text-[var(--color-brand-hover)]'
            : category
              ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand-hover)]'
              : 'bg-[var(--color-brand)] text-white'
      )}
    >
      <h1 className="text-balance font-editorial text-[34px] font-extrabold leading-[1.05] lg:text-[56px]">
        {title}
      </h1>
      <GoodsArt
        name={
          category
            ? pickGoodsArt(
                category.name,
                ...(category.children ?? []).map(({ name }) => name)
              )
            : 'ro'
        }
        className={cn(
          'absolute -bottom-4 right-0 h-[128px] w-[128px] lg:-bottom-8 lg:right-8 lg:h-[210px] lg:w-[210px]',
          isSeasonal && 've-tren-vang'
        )}
      />
    </div>
  );
}
