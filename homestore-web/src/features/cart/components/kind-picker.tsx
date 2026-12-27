'use client';

import React, { useEffect, useRef } from 'react';
import { CloseIcon } from '@/components/layout/site-icons';
import type {
  PublicProductDetail,
  PublicProductVariant,
} from '@/features/catalog/model/public-product';
import { formatVND } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2';

/** Hỏi khách chọn loại nào; bấm một loại là xong, không cần thêm nút xác nhận. */
export function KindPicker({
  product,
  title,
  onPick,
  onClose,
}: {
  product: PublicProductDetail;
  title: string;
  onPick: (variant: PublicProductVariant) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cover = product.media?.[0];

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="chon-loai"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current.close();
      }}
      className="m-auto w-[min(440px,calc(100vw-32px))] rounded-[var(--radius-surface)] bg-white p-0 text-[var(--color-primary)] backdrop:bg-[rgb(15_70_52/0.6)]"
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="chon-loai" className="text-xl font-bold leading-snug">
              {title}
            </h2>
            <p className="break-words text-[var(--color-muted)]">
              {product.name}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={() => dialog.current?.close()}
            className={`-mr-2 -mt-2 grid h-12 w-12 shrink-0 place-items-center rounded-[var(--radius-control)] hover:bg-[var(--color-brand-soft)] ${focusRing}`}
          >
            <CloseIcon aria-hidden="true" />
          </button>
        </div>
        <ul className="mt-4 grid gap-2.5">
          {product.variants?.map((variant) => {
            const picture =
              product.media?.find(
                ({ variantId }) => variantId === variant.id
              ) ?? cover;
            const canBuy = variant.inStock && variant.price > 0;
            return (
              <li key={variant.id}>
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onPick(variant)}
                  className={`flex min-h-[64px] w-full items-center gap-3 rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] py-1.5 pl-2 pr-4 text-left hover:border-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] disabled:pointer-events-none disabled:opacity-55 ${focusRing}`}
                >
                  {picture && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pictureAt(picture.url, 200)}
                      alt=""
                      width={48}
                      height={48}
                      className="h-12 w-12 shrink-0 rounded-[6px] object-cover"
                    />
                  )}
                  <span className="min-w-0 flex-1 break-words font-bold leading-tight">
                    {variant.title}
                  </span>
                  <span className="shrink-0 font-bold text-[var(--color-price)]">
                    {!variant.inStock
                      ? 'Tạm hết'
                      : canBuy
                        ? formatVND(variant.price)
                        : 'Liên hệ'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </dialog>
  );
}
