'use client';

import { useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import type { DeliveryPoint } from '@/features/order/model/order';

const TILE = 256;
const INITIAL: DeliveryPoint = { latitude: 16, longitude: 107.7 };
const action =
  'min-h-11 rounded-lg border border-[var(--color-border)] px-3 font-semibold focus-visible:outline-2';
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function project(point: DeliveryPoint, zoom: number) {
  const size = TILE * 2 ** zoom;
  const sine = Math.sin((point.latitude * Math.PI) / 180);
  return {
    x: ((point.longitude + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * size,
  };
}

function unproject(x: number, y: number, zoom: number): DeliveryPoint {
  const size = TILE * 2 ** zoom;
  const latitude =
    (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / size))) * 180) / Math.PI;
  return {
    latitude: Number(clamp(latitude, -85, 85).toFixed(6)),
    longitude: Number(clamp((x / size) * 360 - 180, -180, 180).toFixed(6)),
  };
}

export function DeliveryMap({
  point,
  onChange,
}: {
  point?: DeliveryPoint;
  onChange: (point?: DeliveryPoint) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const [center, setCenter] = useState(point ?? INITIAL);
  const [zoom, setZoom] = useState(point ? 17 : 6);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState('');
  const position = project(center, zoom);
  const xTile = Math.floor(position.x / TILE);
  const yTile = Math.floor(position.y / TILE);
  const tileCount = 2 ** zoom;
  const tiles = [-1, 0, 1]
    .flatMap((dx) =>
      [-1, 0, 1].map((dy) => ({
        x: xTile + dx,
        y: yTile + dy,
      }))
    )
    .filter(({ x, y }) => x >= 0 && y >= 0 && x < tileCount && y < tileCount);

  function pan(x: number, y: number) {
    setCenter(unproject(position.x + x, position.y + y, zoom));
  }

  function selectOnMap(event: MouseEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    pan(
      event.clientX - bounds.left - bounds.width / 2,
      event.clientY - bounds.top - bounds.height / 2
    );
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const directions: Record<string, [number, number]> = {
      ArrowLeft: [-80, 0],
      ArrowRight: [80, 0],
      ArrowUp: [0, -80],
      ArrowDown: [0, 80],
    };
    const move = directions[event.key];
    if (!move) return;
    event.preventDefault();
    pan(...move);
  }

  function locate() {
    if (!navigator.geolocation) {
      setNotice('Thiết bị chưa cấp được vị trí. Bạn vẫn có thể chọn thủ công.');
      return;
    }
    setLocating(true);
    setNotice('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setCenter({
          latitude: Number(coords.latitude.toFixed(6)),
          longitude: Number(coords.longitude.toFixed(6)),
        });
        setZoom(17);
        setLocating(false);
      },
      () => {
        setNotice(
          'Chưa xác định được vị trí. Hãy thử kéo mốc bằng các nút hoặc chọn trên bản đồ.'
        );
        setLocating(false);
      },
      { timeout: 8000 }
    );
  }

  return (
    <div>
      <button
        type="button"
        className={action}
        onClick={() => {
          setOpened(true);
          dialog.current?.showModal();
        }}
      >
        Ghim vị trí giao hàng
      </button>
      {point && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3" role="status">
          <span>
            Đã ghim {point.latitude.toFixed(6)}, {point.longitude.toFixed(6)}
          </span>
          <button
            type="button"
            className="min-h-11 underline"
            onClick={() => onChange(undefined)}
          >
            Bỏ ghim
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        onClose={() => setOpened(false)}
        aria-labelledby="delivery-map-title"
        className="m-auto max-h-[92dvh] w-[min(92vw,32rem)] overflow-y-auto rounded-xl bg-white p-4 backdrop:bg-black/45"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="delivery-map-title" className="font-bold">
            Chọn chỗ giao hàng
          </h3>
          <button
            type="button"
            className={action}
            onClick={() => dialog.current?.close()}
          >
            Đóng
          </button>
        </div>
        <p className="my-2 text-sm">
          Phóng to và chạm đúng vị trí nhà để đưa ghim vào đó.
        </p>
        {opened && (
          <div
            role="group"
            aria-label="Bản đồ giao hàng. Dùng phím mũi tên để di chuyển."
            tabIndex={0}
            onClick={selectOnMap}
            onKeyDown={navigate}
            className="relative mx-auto h-72 max-w-96 cursor-crosshair overflow-hidden rounded-lg bg-[var(--color-brand-soft)] focus-visible:outline-2"
          >
            {tiles.map(({ x, y }) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${zoom}-${x}-${y}`}
                src={`https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`}
                alt=""
                width={TILE}
                height={TILE}
                draggable={false}
                className="pointer-events-none absolute max-w-none"
                style={{
                  left: `calc(50% + ${x * TILE - position.x}px)`,
                  top: `calc(50% + ${y * TILE - position.y}px)`,
                }}
              />
            ))}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-[var(--color-price)] shadow-md"
            />
            <a
              href="https://www.openstreetmap.org/copyright"
              onClick={(event) => event.stopPropagation()}
              target="_blank"
              rel="noreferrer"
              className="absolute bottom-0 right-0 bg-white px-1 py-1 text-xs underline"
            >
              © OpenStreetMap
            </a>
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={action}
            aria-label="Thu nhỏ"
            disabled={zoom <= 5}
            onClick={() => setZoom(zoom - 1)}
          >
            −
          </button>
          <button
            type="button"
            className={action}
            aria-label="Phóng to"
            disabled={zoom >= 19}
            onClick={() => setZoom(zoom + 1)}
          >
            +
          </button>
          <button
            type="button"
            className={action}
            disabled={locating}
            onClick={locate}
          >
            {locating ? 'Đang xác định…' : 'Vị trí của tôi'}
          </button>
        </div>
        {notice && (
          <p role="status" className="mt-2 text-sm">
            {notice}
          </p>
        )}
        <button
          type="button"
          disabled={zoom < 14}
          className="mt-3 min-h-11 w-full rounded-lg bg-[var(--color-brand)] px-3 font-bold text-white disabled:opacity-50"
          onClick={() => {
            onChange(center);
            dialog.current?.close();
          }}
        >
          {zoom < 14 ? 'Phóng to để ghim chính xác' : 'Dùng vị trí này'}
        </button>
      </dialog>
    </div>
  );
}
