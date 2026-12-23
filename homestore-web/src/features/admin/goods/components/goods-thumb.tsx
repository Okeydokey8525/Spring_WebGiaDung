import React from 'react';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import { pictureAt } from '@/lib/picture-size';

/** Ảnh nhỏ đầu dòng trong các danh sách quản trị; món chưa có ảnh thì dùng hình vẽ theo tên. */
export function GoodsThumb({
  imageUrl,
  name,
}: {
  imageUrl: string | null;
  name: string;
}) {
  return (
    <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-control)] bg-[var(--color-brand-soft)]">
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={pictureAt(imageUrl, 200)}
          alt=""
          loading="lazy"
          width={64}
          height={64}
          className="h-full w-full object-cover"
        />
      ) : (
        <GoodsArt name={pickGoodsArt(name, '')} className="h-12 w-12" />
      )}
    </span>
  );
}
