'use client';

import { useState } from 'react';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import { pictureAt } from '@/lib/picture-size';

export function CartPicture({
  url,
  name,
}: {
  url?: string | null;
  name: string;
}) {
  return url ? (
    <CartPhoto key={url} url={url} name={name} />
  ) : (
    <CartPlaceholder name={name} />
  );
}

function CartPhoto({ url, name }: { url: string; name: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <CartPlaceholder name={name} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={pictureAt(url, 200)}
      alt={name}
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}

function CartPlaceholder({ name }: { name: string }) {
  return (
    <span
      className="grid h-full w-full place-items-center bg-[var(--color-brand-soft)]"
      role="img"
      aria-label="Chưa có ảnh sản phẩm"
    >
      <GoodsArt name={pickGoodsArt(name)} className="h-2/3 w-2/3" />
    </span>
  );
}
