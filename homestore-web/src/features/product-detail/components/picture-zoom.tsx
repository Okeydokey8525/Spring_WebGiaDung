'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CloseIcon } from '@/components/layout/site-icons';
import type { PublicMedia } from '@/features/catalog/model/public-product';
import { pictureAt } from '@/lib/picture-size';

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const SWIPE_PX = 60;

interface View {
  scale: number;
  x: number;
  y: number;
}
const WHOLE: View = { scale: 1, x: 0, y: 0 };

const button =
  'grid h-12 min-w-12 place-items-center rounded-[var(--radius-control)] bg-white/15 px-3 text-2xl font-bold hover:bg-white/30 disabled:opacity-30 focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-sun)]';

/**
 * Xem ảnh lớn: lăn chuột, chụm hai ngón, chạm đúp hoặc bấm + − để phóng; kéo để xem góc khác.
 * Đang xem cả ảnh thì vuốt ngang hoặc phím mũi tên để sang ảnh bên cạnh.
 */
export function PictureZoom({
  media,
  index,
  name,
  onIndexChange,
  onClose,
}: {
  media: PublicMedia[];
  index: number;
  name: string;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const swipeFrom = useRef<number | null>(null);
  const [view, setView] = useState(WHOLE);
  const [isHeld, setIsHeld] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  /** Không cho kéo ảnh ra khỏi khung. */
  const keepInside = ({ scale, x, y }: View): View => {
    const box = stage.current?.getBoundingClientRect();
    if (!box || scale <= 1) return WHOLE;
    const limitX = (box.width * (scale - 1)) / 2;
    const limitY = (box.height * (scale - 1)) / 2;
    return {
      scale,
      x: Math.min(limitX, Math.max(-limitX, x)),
      y: Math.min(limitY, Math.max(-limitY, y)),
    };
  };

  /** Phóng quanh điểm đang trỏ, để chỗ khách muốn xem không chạy đi. */
  const zoom = (factor: number, at?: { x: number; y: number }) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return;
    const pointX = at ? at.x - box.left - box.width / 2 : 0;
    const pointY = at ? at.y - box.top - box.height / 2 : 0;
    setView((current) => {
      const scale = Math.min(MAX_SCALE, Math.max(1, current.scale * factor));
      const ratio = scale / current.scale;
      return keepInside({
        scale,
        x: pointX - (pointX - current.x) * ratio,
        y: pointY - (pointY - current.y) * ratio,
      });
    });
  };

  const go = (step: number) => {
    const next = index + step;
    if (next < 0 || next >= media.length) return;
    setView(WHOLE);
    onIndexChange(next);
  };

  const release = (event: React.PointerEvent) => {
    fingers.current.delete(event.pointerId);
    if (fingers.current.size > 0) return;
    setIsHeld(false);
    const from = swipeFrom.current;
    swipeFrom.current = null;
    if (from === null || event.type === 'pointercancel') return;
    const moved = event.clientX - from;
    if (Math.abs(moved) > SWIPE_PX) go(moved < 0 ? 1 : -1);
  };

  const current = media[index];

  return (
    <dialog
      ref={dialog}
      aria-label={`Ảnh lớn ${name}`}
      onClose={onClose}
      onKeyDown={(event) => {
        const actions: Record<string, () => void> = {
          ArrowLeft: () => go(-1),
          ArrowRight: () => go(1),
          '+': () => zoom(1.5),
          '=': () => zoom(1.5),
          '-': () => zoom(1 / 1.5),
          '0': () => setView(WHOLE),
        };
        actions[event.key]?.();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-[#0b2c21] p-0 text-white open:flex open:flex-col"
    >
      <div className="flex items-center justify-between gap-3 py-2 pl-4 pr-2">
        <p className="min-w-0 truncate font-medium" aria-live="polite">
          {media.length > 1 && `Ảnh ${index + 1}/${media.length}`}
        </p>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-control)] px-3 font-bold hover:bg-white/15 focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-sun)]"
        >
          Đóng
          <CloseIcon aria-hidden="true" width={22} height={22} />
        </button>
      </div>

      <div
        ref={stage}
        onWheel={(event) =>
          zoom(event.deltaY < 0 ? 1.2 : 1 / 1.2, {
            x: event.clientX,
            y: event.clientY,
          })
        }
        onDoubleClick={(event) =>
          view.scale > 1
            ? setView(WHOLE)
            : zoom(DOUBLE_TAP_SCALE, { x: event.clientX, y: event.clientY })
        }
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          fingers.current.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY,
          });
          swipeFrom.current =
            fingers.current.size === 1 && view.scale === 1
              ? event.clientX
              : null;
          setIsHeld(true);
        }}
        onPointerMove={(event) => {
          const before = fingers.current.get(event.pointerId);
          if (!before) return;
          const now = { x: event.clientX, y: event.clientY };
          const other = [...fingers.current].find(
            ([id]) => id !== event.pointerId
          )?.[1];
          fingers.current.set(event.pointerId, now);
          if (other) {
            const apart = (point: { x: number; y: number }) =>
              Math.hypot(point.x - other.x, point.y - other.y) || 1;
            zoom(apart(now) / apart(before), {
              x: (now.x + other.x) / 2,
              y: (now.y + other.y) / 2,
            });
          } else
            setView((old) =>
              keepInside({
                scale: old.scale,
                x: old.x + now.x - before.x,
                y: old.y + now.y - before.y,
              })
            );
        }}
        onPointerUp={release}
        onPointerCancel={release}
        className={`min-h-0 flex-1 touch-none select-none overflow-hidden ${view.scale > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={current.id}
          src={pictureAt(current.url, 1200)}
          alt={current.altText || `${name}, ảnh ${index + 1}`}
          draggable={false}
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          }}
          className={`h-full w-full object-contain ${isHeld ? '' : 'transition-transform duration-150'}`}
        />
      </div>

      <div className="flex items-center justify-center gap-2 px-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
        {media.length > 1 && (
          <button
            type="button"
            aria-label="Ảnh trước"
            disabled={index === 0}
            onClick={() => go(-1)}
            className={button}
          >
            ‹
          </button>
        )}
        <button
          type="button"
          aria-label="Thu nhỏ"
          disabled={view.scale <= 1}
          onClick={() => zoom(1 / 1.5)}
          className={button}
        >
          −
        </button>
        <button
          type="button"
          aria-label="Phóng to"
          disabled={view.scale >= MAX_SCALE}
          onClick={() => zoom(1.5)}
          className={button}
        >
          +
        </button>
        {media.length > 1 && (
          <button
            type="button"
            aria-label="Ảnh sau"
            disabled={index === media.length - 1}
            onClick={() => go(1)}
            className={button}
          >
            ›
          </button>
        )}
      </div>
    </dialog>
  );
}
