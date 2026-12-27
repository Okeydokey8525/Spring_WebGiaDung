import React from 'react';
import Link from 'next/link';
import { GoodsArt } from '@/components/brand/goods-art';
import { categoryHref } from '@/features/catalog/model/home-groups';
import type { PublicCategoryTreeItem } from '@/features/catalog/model/public-product';
import { cn } from '@/lib/utils/cn';
import { CategoryPicture } from './category-picture';

const tileClass =
  'group h-full overflow-hidden rounded-[var(--radius-surface)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2';
const smallTileClass = 'flex min-h-[220px] flex-col lg:min-h-[268px]';
const smallTitleClass =
  'block text-balance font-editorial text-[25px] font-bold leading-[1.05] lg:text-[30px]';

function childNames(category: PublicCategoryTreeItem, limit: number): string {
  return (category.children ?? [])
    .slice(0, limit)
    .map(({ name }, index) =>
      index === 0
        ? name
        : name.charAt(0).toLocaleLowerCase('vi-VN') + name.slice(1)
    )
    .join(', ');
}

/** Ô theo việc trong nhà. Nhóm đứng đầu được ô lớn, nên đổi mùa chỉ cần đổi thứ tự danh mục trong trang quản trị. */
export function NeedTiles({
  categories,
}: {
  categories: PublicCategoryTreeItem[];
}) {
  const [featured, ...others] = categories;

  // Ô "Tất cả các món" giãn ra cho kín hàng cuối: 2 cột trên điện thoại, 3 cột trên máy tính.
  const allSpanMobile = others.length % 2 === 0 ? 2 : 1;
  const allSpanDesktop = 3 - (others.length % 3);

  return (
    <ul className="mt-4 grid grid-cols-2 gap-2.5 lg:mt-5 lg:grid-cols-3 lg:gap-3.5">
      {featured && (
        <li className="col-span-full">
          <Link
            href={categoryHref(featured.slug)}
            className={cn(
              tileClass,
              'grid min-h-[190px] grid-cols-2 bg-[var(--color-sun)] lg:min-h-[290px]'
            )}
          >
            <span className="self-center p-3.5 lg:p-6">
              <span className="block text-balance font-editorial text-[34px] font-bold leading-[1.05] text-[var(--color-brand-hover)] lg:text-[56px]">
                {featured.name}
              </span>
              <span className="mt-1.5 block text-[17px] leading-snug lg:text-xl">
                {childNames(featured, 3)}
              </span>
            </span>
            <CategoryPicture category={featured} className="relative" />
          </Link>
        </li>
      )}

      {others.map((category, index) => (
        <li key={category.id}>
          <Link
            href={categoryHref(category.slug)}
            className={cn(
              tileClass,
              smallTileClass,
              index % 4 === 0 || index % 4 === 3
                ? 'bg-[var(--color-accent-warm)]'
                : 'bg-[var(--color-brand-soft)]'
            )}
          >
            <span className="block p-3 lg:p-4">
              <span
                className={cn(
                  smallTitleClass,
                  'text-[var(--color-brand-hover)]'
                )}
              >
                {category.name}
              </span>
              <span className="mt-1 block text-[15px] leading-snug">
                {childNames(category, 2)}
              </span>
            </span>
            <CategoryPicture
              category={category}
              className="relative min-h-[104px] flex-1"
            />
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
          className={cn(
            tileClass,
            'relative block min-h-[188px] bg-[var(--color-brand)] p-3 text-white lg:p-4'
          )}
        >
          <span className={cn(smallTitleClass, 'max-w-[9ch]')}>
            Tất cả các món
          </span>
          <span className="mt-1 block text-[15px] leading-snug">
            Xem hết hàng trong shop
          </span>
          <GoodsArt
            name="ro"
            className="absolute -bottom-3 -right-2 h-[92px] w-[92px] transition-transform duration-200 group-hover:-translate-y-1.5 lg:h-[124px] lg:w-[124px]"
          />
        </Link>
      </li>
    </ul>
  );
}
