import React from 'react';
import Link from 'next/link';
import { GoodsArt, pickGoodsArt, type GoodsArtName } from '@/components/brand/goods-art';
import type { PublicCategoryTreeItem } from '@/features/catalog/model/public-product';
import { cn } from '@/lib/utils/cn';

const tileClass =
  'group relative block overflow-hidden rounded-[var(--radius-surface)] p-3.5 focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2 lg:p-5';

const smallTileClass = 'min-h-[150px] lg:min-h-[196px]';

const smallArtClass =
  'absolute -bottom-3 -right-2 h-[92px] w-[92px] transition-transform duration-200 group-hover:-translate-y-1.5 lg:h-[124px] lg:w-[124px]';

const smallTitleClass =
  'block font-editorial text-[25px] font-bold leading-[1.05] lg:text-[30px]';

function categoryArt(category: PublicCategoryTreeItem): GoodsArtName {
  return pickGoodsArt(
    category.name,
    ...(category.children ?? []).map((child) => child.name)
  );
}

function childNames(category: PublicCategoryTreeItem, limit: number): string {
  return (category.children ?? [])
    .slice(0, limit)
    .map(({ name }, index) =>
      index === 0 ? name : name.charAt(0).toLocaleLowerCase('vi-VN') + name.slice(1)
    )
    .join(', ');
}

/**
 * Ô theo việc trong nhà, lấy từ danh mục gốc của shop. Danh mục có thứ tự nhỏ nhất được ô lớn,
 * nên đổi mùa chỉ cần đổi thứ tự danh mục trong trang quản trị.
 */
export function NeedTiles({ categories }: { categories: PublicCategoryTreeItem[] }) {
  const [featured, ...others] = categories;

  // Ô "Tất cả các món" giãn ra cho kín hàng cuối: 2 cột trên điện thoại, 3 cột trên máy tính.
  const smallCount = others.length + 1;
  const allSpanMobile = smallCount % 2 === 0 ? 1 : 2;
  const allSpanDesktop = 3 - (others.length % 3);

  return (
    <ul className="mt-4 grid grid-cols-2 gap-2.5 lg:mt-5 lg:grid-cols-3 lg:gap-3.5">
      {featured && (
        <li className="col-span-full">
          <Link
            href={`/products?category=${encodeURIComponent(featured.slug)}`}
            className={cn(tileClass, 'min-h-[178px] bg-[var(--color-sun)] lg:min-h-[260px]')}
          >
            <span className="relative z-10 block max-w-[62%] font-editorial text-[38px] font-bold leading-[1.05] text-[var(--color-brand-hover)] lg:text-[64px]">
              {featured.name}
            </span>
            <span className="relative z-10 mt-1 block max-w-[16ch] text-[17px] leading-snug lg:max-w-[22ch] lg:text-xl">
              {childNames(featured, 3)}
            </span>
            <GoodsArt
              name={categoryArt(featured)}
              className="ve-tren-vang absolute -bottom-6 -right-2.5 h-[178px] w-[178px] transition-transform duration-200 group-hover:-translate-y-2 lg:-bottom-10 lg:right-6 lg:h-[300px] lg:w-[300px]"
            />
          </Link>
        </li>
      )}

      {others.map((category, index) => (
        <li key={category.id}>
          <Link
            href={`/products?category=${encodeURIComponent(category.slug)}`}
            className={cn(
              tileClass,
              smallTileClass,
              index % 4 === 0 || index % 4 === 3
                ? 'bg-[var(--color-accent-warm)]'
                : 'bg-[var(--color-brand-soft)]'
            )}
          >
            <span className={cn(smallTitleClass, 'text-[var(--color-brand-hover)]')}>
              {category.name}
            </span>
            <span className="relative z-10 mt-1 block max-w-[15ch] text-[15px] leading-snug">
              {childNames(category, 3)}
            </span>
            <GoodsArt name={categoryArt(category)} className={smallArtClass} />
          </Link>
        </li>
      ))}

      <li
        className={cn(
          allSpanMobile === 2 && 'col-span-2',
          allSpanDesktop === 1 && 'lg:col-span-1',
          allSpanDesktop === 2 && 'lg:col-span-2',
          allSpanDesktop === 3 && 'lg:col-span-3'
        )}
      >
        <Link
          href="/products"
          className={cn(tileClass, smallTileClass, 'bg-[var(--color-brand)] text-white')}
        >
          <span className={cn(smallTitleClass, 'max-w-[9ch]')}>Tất cả các món</span>
          <span className="relative z-10 mt-1 block max-w-[15ch] text-[15px] leading-snug">
            Xem hết hàng trong shop
          </span>
          <GoodsArt name="ro" className={smallArtClass} />
        </Link>
      </li>
    </ul>
  );
}
