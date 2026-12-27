'use client';

import React, { useRef } from 'react';
import { CameraIcon } from '@/components/layout/site-icons';
import type { Picture } from '@/features/admin/banners/model/banner-draft';
import {
  focusRing,
  inputBox,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import {
  type DraftPart,
  insertPicture,
  MAX_PICTURES,
  removePicture,
} from '../model/body-draft';

/** Viết chữ rồi thêm ảnh ngay chỗ đang viết, không phải nhớ ký hiệu nào. */
export function BodyEditor({
  id,
  label,
  isShort = false,
  draft,
  error,
  onChange,
  openPicture,
}: {
  /** Id của ô chữ đầu tiên. */
  id: string;
  label: string;
  /** Ô đầu thấp hơn, cho phần viết không bắt buộc. */
  isShort?: boolean;
  draft: DraftPart[];
  error?: string;
  onChange: (draft: DraftPart[]) => void;
  openPicture: (file: File) => Picture;
}) {
  // Bấm nút thêm ảnh thì ô chữ mất con trỏ, nên phải nhớ lại từ trước.
  const carets = useRef(new Map<number, number>());
  const pictureCount = draft.filter((part) => 'picture' in part).length;
  const change = (key: number, next: object) =>
    onChange(
      draft.map((part) => (part.key === key ? { ...part, ...next } : part))
    );

  return (
    <div role="group" aria-labelledby={`${id}-ten`}>
      <p id={`${id}-ten`} className="mb-1.5 font-bold">
        {label}
      </p>
      <div className="grid gap-3">
        {draft.map((part, index) =>
          'text' in part ? (
            <div key={part.key}>
              <textarea
                id={index === 0 ? id : undefined}
                aria-label={index === 0 ? label : 'Viết tiếp dưới ảnh'}
                aria-describedby={`${id}-ghi-chu`}
                aria-invalid={(index === 0 && Boolean(error)) || undefined}
                placeholder={index === 0 ? undefined : 'Viết tiếp…'}
                rows={draft.length === 1 && !isShort ? 10 : 3}
                maxLength={20000}
                value={part.text}
                onSelect={({ currentTarget }) =>
                  carets.current.set(part.key, currentTarget.selectionEnd)
                }
                onChange={(event) =>
                  change(part.key, { text: event.target.value })
                }
                className={`${inputBox} block py-3 leading-relaxed [field-sizing:content] ${draft.length === 1 && !isShort ? 'min-h-72' : 'min-h-24'}`}
              />
              {pictureCount < MAX_PICTURES && (
                <label
                  className={`${outlineButton} mt-2 cursor-pointer has-focus-visible:ring-3 has-focus-visible:ring-[var(--color-focus-ring)] has-focus-visible:ring-offset-2`}
                >
                  <CameraIcon width={24} height={24} />
                  Thêm ảnh ở đây
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={({ currentTarget: input }) => {
                      const file = input.files?.[0];
                      if (file)
                        onChange(
                          insertPicture(
                            draft,
                            part.key,
                            carets.current.get(part.key) ?? part.text.length,
                            openPicture(file)
                          )
                        );
                      input.value = '';
                    }}
                  />
                </label>
              )}
            </div>
          ) : (
            <figure
              key={part.key}
              className="rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] p-3"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={part.picture.src}
                alt=""
                className="mx-auto max-h-80 max-w-full rounded-[var(--radius-control)]"
              />
              <input
                type="text"
                aria-label="Chú thích ảnh"
                placeholder="Chú thích ảnh (không bắt buộc)"
                autoComplete="off"
                maxLength={150}
                value={part.caption}
                onChange={(event) =>
                  change(part.key, { caption: event.target.value })
                }
                className={`${inputBox} mt-3`}
              />
              <button
                type="button"
                onClick={() => onChange(removePicture(draft, part.key))}
                className={`mt-1 min-h-11 rounded-[var(--radius-control)] font-medium underline ${focusRing}`}
              >
                Bỏ ảnh này
              </button>
            </figure>
          )
        )}
      </div>
      <div id={`${id}-ghi-chu`} className="mt-1.5 text-[15px]">
        {error && (
          <p className="font-medium text-[var(--color-price)]">{error}</p>
        )}
        <p className="text-[var(--color-muted)]">
          Xuống dòng hai lần để sang đoạn mới. Ảnh nằm dưới đoạn đang có con
          trỏ.
        </p>
      </div>
    </div>
  );
}
