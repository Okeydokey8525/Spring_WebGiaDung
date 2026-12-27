import React from 'react';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import type { PublicCategoryTreeItem } from '@/features/catalog/model/public-product';
import { pictureAt } from '@/lib/picture-size';
import { cn } from '@/lib/utils/cn';

/** Ảnh thật phủ kín khung; nhóm chưa có ảnh nào thì hiện hình vẽ. */
export function CategoryPicture({
  category,
  size = 600,
  className,
}: {
  category: PublicCategoryTreeItem;
  size?: 200 | 600;
  className?: string;
}) {
  return (
    <span
      className={cn('grid place-items-center overflow-hidden', className)}
      aria-hidden="true"
    >
      {category.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={pictureAt(category.imageUrl, size)}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
      ) : (
        <GoodsArt
          name={pickGoodsArt(
            category.name,
            ...(category.children ?? []).map(({ name }) => name)
          )}
          className="h-[80%] w-[80%]"
        />
      )}
    </span>
  );
}
