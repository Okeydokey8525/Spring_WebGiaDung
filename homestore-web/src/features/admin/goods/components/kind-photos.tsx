'use client';

import React from 'react';
import { pictureAt } from '@/lib/picture-size';
import type { KindDraft } from '../model/goods-draft';
import type { Photo } from './photo-picker';
import { focusRing } from './styles';

/** Khách bấm loại nào thì trang món nhảy tới ảnh gắn ở đây. Một ảnh chỉ thuộc một loại. */
export function KindPhotos({
  photos,
  kinds,
  index,
  onChange,
}: {
  photos: Photo[];
  kinds: KindDraft[];
  index: number;
  onChange: (kinds: KindDraft[]) => void;
}) {
  const ready = photos.filter((photo) => photo.url);
  if (ready.length === 0) return null;

  const toggle = (url: string) =>
    onChange(
      kinds.map((kind, i) => {
        const others = kind.images.filter((image) => image !== url);
        const isAdded = i === index && others.length === kind.images.length;
        return { ...kind, images: isAdded ? [...others, url] : others };
      })
    );

  return (
    <div role="group" aria-label={`Ảnh của loại ${index + 1}`}>
      <p className="font-bold">Ảnh của loại này</p>
      <p className="text-[15px] text-[var(--color-muted)]">
        Bấm vào ảnh chụp đúng loại này. Ảnh chụp chung thì để nguyên.
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {ready.map((photo) => {
          const url = photo.url as string;
          const owner = kinds.findIndex(({ images }) => images.includes(url));
          const number = photos.indexOf(photo) + 1;
          return (
            <li key={photo.key}>
              <button
                type="button"
                aria-pressed={owner === index}
                aria-label={
                  owner >= 0 && owner !== index
                    ? `Ảnh ${number}, đang thuộc loại ${owner + 1}`
                    : `Ảnh ${number}`
                }
                onClick={() => toggle(url)}
                className={`relative block h-[72px] w-[72px] overflow-hidden rounded-[var(--radius-control)] border-3 border-[var(--color-border)] aria-pressed:border-[var(--color-brand)] ${focusRing}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.preview ?? pictureAt(url, 200)}
                  alt=""
                  className={`h-full w-full object-cover ${owner >= 0 && owner !== index ? 'opacity-40' : ''}`}
                />
                {owner >= 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 bg-[var(--color-brand)] text-center text-[13px] font-bold text-white"
                  >
                    {owner === index ? 'Đã chọn' : `Loại ${owner + 1}`}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
