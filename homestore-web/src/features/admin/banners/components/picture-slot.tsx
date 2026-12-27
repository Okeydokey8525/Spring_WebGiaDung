'use client';

import React, { useState } from 'react';
import { CameraIcon } from '@/components/layout/site-icons';
import type { Picture } from '../model/banner-draft';

/** Khung đúng tỉ lệ khách sẽ thấy. Ảnh thừa thì kéo thanh trượt để chọn phần giữ lại. */
export function PictureSlot({
  id,
  label,
  guide,
  minWidth = 0,
  ratio,
  picture,
  invalid = false,
  onPick,
  onMove,
}: {
  id: string;
  label: string;
  /** Tỉ lệ và cỡ ảnh nên dùng. */
  guide?: string;
  /** Phần ảnh giữ lại hẹp hơn chừng này (điểm ảnh) thì báo sẽ mờ. */
  minWidth?: number;
  ratio: number;
  picture: Picture | null;
  invalid?: boolean;
  onPick: (file: File) => void;
  onMove: (position: number) => void;
}) {
  const [shape, setShape] = useState<{
    src: string;
    ratio: number;
    width: number;
    height: number;
  } | null>(null);
  const isCut =
    picture?.file &&
    shape?.src === picture.src &&
    Math.abs(shape.ratio / ratio - 1) > 0.02;
  const isTooTall = isCut && shape.ratio < ratio;
  const isTooSmall =
    picture?.file &&
    shape?.src === picture.src &&
    Math.min(shape.width, shape.height * ratio) < minWidth;

  return (
    <div>
      <p id={`${id}-ten`} className="mb-1.5 font-bold">
        {label}
      </p>
      <label
        style={{ aspectRatio: ratio }}
        className={`relative grid w-full cursor-pointer place-items-center overflow-hidden rounded-[var(--radius-surface)] text-center font-bold text-[var(--color-brand)] has-focus-visible:ring-3 has-focus-visible:ring-[var(--color-focus-ring)] has-focus-visible:ring-offset-2 ${picture ? 'bg-[var(--color-brand-soft)]' : `border-3 border-dashed bg-[var(--color-surface-subtle)] hover:bg-[var(--color-brand-soft)] ${invalid ? 'border-[var(--color-price)]' : 'border-[var(--color-brand)]'}`}`}
      >
        {picture ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={picture.src}
              alt=""
              onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) =>
                setShape({
                  src: picture.src,
                  ratio: naturalWidth / naturalHeight,
                  width: naturalWidth,
                  height: naturalHeight,
                })
              }
              style={{
                objectPosition: `${picture.position}% ${picture.position}%`,
              }}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <span className="absolute bottom-2 right-2 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] bg-white px-3">
              <CameraIcon width={22} height={22} />
              Đổi ảnh
            </span>
          </>
        ) : (
          <span className="grid justify-items-center gap-1.5">
            <CameraIcon width={40} height={40} />
            Chụp hoặc chọn ảnh
          </span>
        )}
        <input
          id={id}
          type="file"
          accept="image/*"
          aria-labelledby={`${id}-ten`}
          aria-describedby={guide && `${id}-huong-dan`}
          className="sr-only"
          onChange={({ currentTarget: input }) => {
            const file = input.files?.[0];
            if (file) onPick(file);
            // Để chọn lại đúng ảnh vừa bỏ vẫn được.
            input.value = '';
          }}
        />
      </label>
      {guide && (
        <p
          id={`${id}-huong-dan`}
          className="mt-1.5 text-[15px] text-[var(--color-muted)]"
        >
          {guide}
        </p>
      )}
      {isTooSmall && (
        <p
          role="status"
          className="mt-1.5 text-[15px] font-medium text-[var(--color-price)]"
        >
          Ảnh này chỉ {shape.width} × {shape.height}, lên web sẽ mờ. Có ảnh lớn
          hơn thì nên đổi.
        </p>
      )}
      {isCut && (
        <label className="mt-1 flex min-h-11 items-center gap-3">
          <span className="shrink-0">
            {isTooTall ? 'Dời lên, xuống' : 'Dời trái, phải'}
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={picture.position}
            onChange={(event) => onMove(Number(event.target.value))}
            className="h-11 min-w-0 flex-1 accent-[var(--color-brand)]"
          />
        </label>
      )}
    </div>
  );
}
