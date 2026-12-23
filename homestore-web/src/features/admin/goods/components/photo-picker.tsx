'use client';

import React, { useEffect, useRef } from 'react';
import { CameraIcon, CloseIcon } from '@/components/layout/site-icons';
import { pictureAt } from '@/lib/picture-size';
import { localKey } from '@/lib/utils/local-key';
import { AdminError } from '@/features/admin/request';
import { uploadPhoto } from '../data/goods-api';
import { preparePhoto } from '../data/prepare-photo';
import { focusRing } from './styles';

export const MAX_PHOTOS = 10;

export interface Photo {
  key: string;
  /** Địa chỉ trên máy chủ; null khi đang gửi hoặc gửi hỏng. */
  url: string | null;
  /** Ảnh xem trước lấy từ máy, có khi vừa chọn. */
  preview?: string;
  file?: File;
  error?: string;
}

type ChangePhotos = (change: (photos: Photo[]) => Photo[]) => void;

export function PhotoPicker({
  photos,
  onChange,
}: {
  photos: Photo[];
  onChange: ChangePhotos;
}) {
  // Gửi lần lượt từng ảnh: máy yếu không phải mở nhiều ảnh lớn cùng lúc.
  const queue = useRef<Promise<void>>(Promise.resolve());
  const previews = useRef<string[]>([]);

  useEffect(() => {
    const opened = previews.current;
    return () => opened.forEach((preview) => URL.revokeObjectURL(preview));
  }, []);

  const send = (key: string, file: File) => {
    const update = (part: Partial<Photo>) =>
      onChange((current) =>
        current.map((photo) =>
          photo.key === key ? { ...photo, ...part } : photo
        )
      );
    update({ error: undefined });
    queue.current = queue.current.then(async () => {
      try {
        update({ url: await uploadPhoto(await preparePhoto(file)) });
      } catch (cause) {
        update({
          error:
            cause instanceof AdminError
              ? cause.message
              : 'Chưa tải được ảnh này.',
        });
      }
    });
  };

  const add = (files: File[]) => {
    const added = files
      .slice(0, MAX_PHOTOS - photos.length)
      .map((file): Photo & { file: File } => {
        const preview = URL.createObjectURL(file);
        previews.current.push(preview);
        return { key: localKey(), url: null, preview, file };
      });
    onChange((current) => [...current, ...added]);
    added.forEach(({ key, file }) => send(key, file));
  };

  const failed = photos.filter((photo) => photo.error);

  return (
    <fieldset>
      <legend className="mb-1.5 font-bold">Ảnh món</legend>
      <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        {photos.map((photo, index) => (
          <li key={photo.key} className="min-w-0">
            <div className="relative aspect-square overflow-hidden rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.preview ?? pictureAt(photo.url ?? '', 600)}
                alt={`Ảnh ${index + 1}`}
                className={`h-full w-full object-cover ${photo.url ? '' : 'opacity-45'}`}
              />
              {!photo.url && !photo.error && (
                <span className="absolute inset-x-0 bottom-0 bg-[var(--color-brand-hover)] py-1 text-center text-[15px] font-bold text-white">
                  Đang tải…
                </span>
              )}
              {photo.error && photo.file && (
                <button
                  type="button"
                  onClick={() => send(photo.key, photo.file as File)}
                  className="absolute inset-x-0 bottom-0 min-h-11 bg-[var(--color-price)] text-[15px] font-bold text-white"
                >
                  Tải lại
                </button>
              )}
              <button
                type="button"
                aria-label={`Bỏ ảnh ${index + 1}`}
                onClick={() =>
                  onChange((current) =>
                    current.filter(({ key }) => key !== photo.key)
                  )
                }
                className="absolute right-0 top-0 grid h-11 w-11 place-items-center focus:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-[var(--color-sun)]"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--color-brand-hover)] text-white">
                  <CloseIcon width={18} height={18} strokeWidth={3} />
                </span>
              </button>
            </div>
            {index === 0 ? (
              <p className="grid min-h-11 place-items-center text-[15px] font-bold text-[var(--color-brand)]">
                Ảnh bìa
              </p>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onChange((current) => [
                    ...current.filter(({ key }) => key === photo.key),
                    ...current.filter(({ key }) => key !== photo.key),
                  ])
                }
                className={`min-h-11 w-full rounded-[var(--radius-control)] text-[15px] underline ${focusRing}`}
              >
                Làm ảnh bìa
              </button>
            )}
          </li>
        ))}

        {photos.length < MAX_PHOTOS && (
          <li className={photos.length === 0 ? 'col-span-full' : ''}>
            <label
              className={`grid cursor-pointer place-items-center rounded-[var(--radius-surface)] border-3 border-dashed border-[var(--color-brand)] bg-[var(--color-surface-subtle)] text-center font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] has-focus-visible:ring-3 has-focus-visible:ring-[var(--color-focus-ring)] has-focus-visible:ring-offset-2 ${photos.length === 0 ? 'h-44' : 'aspect-square'}`}
            >
              <span className="grid justify-items-center gap-1.5 px-1 leading-tight">
                <CameraIcon width={40} height={40} />
                {photos.length === 0 ? 'Chụp hoặc chọn ảnh' : 'Thêm ảnh'}
              </span>
              <input
                id="mon-anh"
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={({ currentTarget: input }) => {
                  add([...(input.files ?? [])]);
                  // Để chọn lại đúng ảnh vừa bỏ vẫn được.
                  input.value = '';
                }}
              />
            </label>
          </li>
        )}
      </ul>
      <p
        role="status"
        className="mt-1.5 text-[15px] font-medium text-[var(--color-price)] empty:hidden"
      >
        {failed[0]?.error}
      </p>
    </fieldset>
  );
}
