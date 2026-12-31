'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PhoneIcon } from '@/components/layout/site-icons';
import { GoodsThumb } from '@/features/admin/goods/components/goods-thumb';
import {
  errorBox,
  focusRing,
  inputBox,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import { AdminError } from '@/features/admin/request';
import { formatVND } from '@/lib/format-currency';
import { cn } from '@/lib/utils/cn';
import {
  fetchOrderBoard,
  type OrderBoard as Board,
  type OrderRow,
  type OrderStage,
  type OrderTab,
} from '../data/order-board-api';
import { manualSourceLabel } from '../data/manual-order-api';
import { ShippingQueue } from './shipping-queue';
import { carrierLabel } from '../model/shipment';
import { callHref, formatOrderTime, waitingTime } from '../model/order-words';

/** Mục "Cần làm" tải nhiều hơn: đơn chờ gửi nằm dưới đơn chờ gọi, không được khuất sau nút "Xem thêm". */
const pageSizeOf = (tab: OrderTab) => (tab === 'todo' ? 100 : 20);

const tabs: {
  key: OrderTab;
  label: string;
  empty: string;
  count: (counts: Board['counts']) => number;
}[] = [
  {
    key: 'todo',
    label: 'Cần làm',
    empty: 'Không còn đơn nào phải làm.',
    count: ({ call, send, returning, refund }) => call + send + returning + refund,
  },
  {
    key: 'send',
    label: 'Chờ gửi',
    empty: 'Chưa có đơn chờ gửi.',
    count: ({ send }) => send,
  },
  {
    key: 'shipping',
    label: 'Đang giao',
    empty: 'Không có đơn nào đang giao.',
    count: ({ shipping }) => shipping,
  },
  {
    key: 'returning',
    label: 'Hàng hoàn',
    empty: 'Không có hàng hoàn đang chờ nhận hoặc kiểm.',
    count: ({ returning }) => returning,
  },
  {
    key: 'done',
    label: 'Đã giao',
    empty: 'Chưa có đơn nào giao xong.',
    count: ({ done }) => done,
  },
  {
    key: 'cancelled',
    label: 'Đã hủy',
    empty: 'Không có đơn nào bị hủy.',
    count: ({ cancelled, refund }) => cancelled + refund,
  },
  {
    key: 'all',
    label: 'Tất cả',
    empty: 'Shop chưa có đơn nào.',
    count: (counts) => Object.values(counts).reduce((sum, n) => sum + n, 0),
  },
];

const stageNames: Record<OrderStage, string> = {
  CALL: 'Chờ gọi khách',
  SEND: 'Chờ gửi hàng',
  REFUND: 'Phải trả lại tiền',
  SHIPPING: 'Đang giao',
  RETURNING: 'Hàng hoàn cần xử lý',
  DONE: 'Đã giao',
  CANCELLED: 'Đã hủy',
};

const todoGroups: {
  stage: OrderStage;
  title: string;
  count: (counts: Board['counts']) => number;
}[] = [
  { stage: 'CALL', title: 'Gọi cho khách', count: ({ call }) => call },
  { stage: 'SEND', title: 'Gói và gửi hàng', count: ({ send }) => send },
  { stage: 'RETURNING', title: 'Nhận và kiểm hàng hoàn', count: ({ returning }) => returning },
  { stage: 'REFUND', title: 'Trả lại tiền', count: ({ refund }) => refund },
];

function boardHref(tab: OrderTab, query: string): string {
  const params = new URLSearchParams();
  if (tab !== 'todo') params.set('tab', tab);
  if (query) params.set('q', query);
  return params.size > 0 ? `/admin/orders?${params}` : '/admin/orders';
}

function moneyText(row: OrderRow): string {
  const total = formatVND(row.totalAmount);
  if (row.stage === 'CALL' && !row.shippingFeeConfirmed)
    return `${total}, chưa tính ship`;
  if (row.stage === 'CANCELLED' || row.stage === 'RETURNING') return total;
  if (row.stage === 'DONE' && row.paymentMethod === 'COD') {
    if (row.paymentStatus === 'PAID') return `${total}, đã nhận tiền COD`;
    if (row.paymentStatus === 'REFUNDED') return `${total}, đã hoàn tiền`;
    return `${total}, chờ tiền COD`;
  }
  if (row.paymentStatus === 'PAID') return `${total}, khách đã trả`;
  if (row.stage === 'DONE') return `${total}, chưa thu tiền`;
  return row.paymentMethod === 'BANK_TRANSFER'
    ? `${total}, chờ chuyển khoản`
    : `${total}, thu khi giao`;
}

export function OrderBoard({ tab, query }: { tab: OrderTab; query: string }) {
  const router = useRouter();
  const pageSize = pageSizeOf(tab);
  const [loaded, setBoard] = useState<{ tab: OrderTab; query: string; data: Board } | null>(null);
  const board = loaded?.tab === tab && loaded.query === query ? loaded.data : null;
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const typing = useRef<number | undefined>(undefined);
  const shownRows = useRef(0);

  const show = (next: Board) => {
    shownRows.current = next.items.length;
    setBoard({ tab, query, data: next });
    setError('');
  };
  const showError = (cause: unknown) =>
    setError(
      cause instanceof AdminError ? cause.message : 'Chưa tải được danh sách.'
    );

  /** Tải lại đúng số dòng đang xem, làm tròn lên trang để "Xem thêm" không sót đơn. */
  const load = useCallback(
    () =>
      fetchOrderBoard(
        tab,
        query,
        0,
        Math.max(1, Math.ceil(shownRows.current / pageSize)) * pageSize
      ),
    [tab, query, pageSize]
  );

  useEffect(() => {
    let isCurrent = true;
    const refresh = () =>
      load()
        .then((next) => isCurrent && show(next))
        .catch((cause) => isCurrent && showError(cause));
    refresh();

    // Mở lại điện thoại là thấy đơn mới, khỏi phải kéo tải lại.
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      isCurrent = false;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  useEffect(() => () => window.clearTimeout(typing.current), []);

  const showMore = async () => {
    if (!board || isLoading) return;
    setIsLoading(true);
    try {
      const next = await fetchOrderBoard(
        tab,
        query,
        Math.floor(board.items.length / pageSize),
        pageSize
      );
      const shown = new Set(board.items.map(({ id }) => id));
      show({
        ...next,
        items: [
          ...board.items,
          ...next.items.filter(({ id }) => !shown.has(id)),
        ],
      });
    } catch (cause) {
      showError(cause);
    }
    setIsLoading(false);
  };

  return (
    <div className="mt-5">
      <input
        type="search"
        aria-label="Tìm đơn"
        placeholder="Tên, số điện thoại, mã đơn hoặc vận đơn"
        defaultValue={query}
        onChange={(event) => {
          const next = event.target.value.trim();
          window.clearTimeout(typing.current);
          // Khi đóng gói, giữ tìm kiếm trong danh sách chờ gửi.
          typing.current = window.setTimeout(
            () =>
              router.replace(boardHref(tab === 'send' ? 'send' : next ? 'all' : 'todo', next), {
                scroll: false,
              }),
            350
          );
        }}
        className={`${inputBox} max-w-xl`}
      />

      <nav
        aria-label="Lọc đơn"
        className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {tabs.map(({ key, label, count }) => (
          <Link
            key={key}
            href={boardHref(key, query)}
            replace
            scroll={false}
            aria-current={key === tab ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[var(--radius-control)] px-3.5 font-bold',
              key === tab
                ? 'bg-[var(--color-brand)] text-white'
                : 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] hover:bg-[#cfe7c6]',
              focusRing
            )}
          >
            {label}
            {board && (
              <span className="font-medium">{count(board.counts)}</span>
            )}
          </Link>
        ))}
      </nav>

      {tab === 'done' && (
        <Link href="/admin/orders/reconciliation?awaitingCod=true"
          className={`mt-3 inline-flex min-h-11 items-center font-medium text-[var(--color-brand)] underline ${focusRing}`}>
          Đối soát các đơn đã giao chờ tiền COD
        </Link>
      )}

      {error && (
        <div role="alert" className={`${errorBox} mt-3`}>
          {error}
          <button
            type="button"
            onClick={() => load().then(show).catch(showError)}
            className={`${outlineButton} mt-3 flex bg-white`}
          >
            Tải lại
          </button>
        </div>
      )}

      {!board && !error && (
        <p role="status" className="py-8 text-[var(--color-muted)]">
          Đang tải…
        </p>
      )}

      {board && board.items.length === 0 && (
        <p className="py-8 text-lg">
          {query
            ? `Không có đơn nào khớp “${query}”.`
            : tabs.find(({ key }) => key === tab)?.empty}
        </p>
      )}

      {board && tab === 'todo' && <GroupLinks counts={board.counts} />}

      {board && tab === 'send' && <ShippingQueue key={query} rows={board.items} refresh={async () => {
        try { show(await load()); } catch (cause) { showError(cause); }
      }} />}

      {board && tab !== 'send' &&
        board.items.length > 0 &&
        (tab === 'todo' ? (
          todoGroups.map(({ stage, title, count }) => {
            const rows = board.items.filter((row) => row.stage === stage);
            if (rows.length === 0) return null;
            return (
              <section key={stage} id={stage} className="mt-6 scroll-mt-20">
                <h2 className="font-editorial text-2xl font-extrabold text-[var(--color-brand)]">
                  {title} ({count(board.counts)})
                </h2>
                <OrderRows rows={rows} />
              </section>
            );
          })
        ) : (
          <div className="mt-2">
            <OrderRows rows={board.items} showStage={tab === 'all'} />
          </div>
        ))}

      {board && board.items.length < board.total && (
        <button
          type="button"
          aria-disabled={isLoading}
          onClick={showMore}
          className={`${outlineButton} mt-5 w-full sm:w-auto`}
        >
          Xem thêm {Math.min(pageSize, board.total - board.items.length)} đơn
        </button>
      )}
    </div>
  );
}

/** Lối tắt tới từng nhóm việc; chỉ có một nhóm thì không cần. */
function GroupLinks({ counts }: { counts: Board['counts'] }) {
  const groups = todoGroups.filter(({ count }) => count(counts) > 0);
  if (groups.length < 2) return null;
  return (
    <nav aria-label="Nhóm việc" className="mt-2 flex flex-wrap gap-x-5">
      {groups.map(({ stage, title, count }) => (
        <a
          key={stage}
          href={`#${stage}`}
          className={`inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-medium text-[var(--color-brand)] underline ${focusRing}`}
        >
          {title} ({count(counts)})
        </a>
      ))}
    </nav>
  );
}

export function OrderRows({
  rows,
  showStage = false,
}: {
  rows: OrderRow[];
  showStage?: boolean;
}) {
  return (
    <ul>
      {rows.map((row) => (
        <li
          key={row.id}
          className="flex items-center gap-2 border-b-2 border-[var(--color-brand-soft)] py-3"
        >
          <Link
            href={`/admin/orders/${row.id}`}
            className={`flex min-w-0 flex-1 items-start gap-3 rounded-[var(--radius-control)] lg:items-center lg:gap-5 ${focusRing}`}
          >
            <GoodsThumb imageUrl={row.imageUrl} name={row.goods} />
            <span className="grid min-w-0 flex-1 gap-0.5 lg:grid-cols-[1fr_1.6fr_1.1fr] lg:items-center lg:gap-4">
              <span className="min-w-0">
                <span className="block break-words text-lg font-bold leading-snug">
                  {row.customerName}
                </span>
                <span className="block text-[15px] text-[var(--color-muted)]">
                  {[row.ward, row.province].filter(Boolean).join(', ')}
                </span>
                {row.source && row.source !== 'WEB' && (
                  <span className="text-sm font-semibold text-[var(--color-brand)]">
                    {manualSourceLabel[row.source]}
                  </span>
                )}
              </span>
              <span className="line-clamp-2 break-words">{row.goods}</span>
              <span className="text-[15px]">
                <span className="block font-bold">{moneyText(row)}</span>
                {showStage && (
                  <span className="block font-bold text-[var(--color-brand)]">
                    {stageNames[row.stage]}
                  </span>
                )}
                {row.shipment.carrier && (
                  <span className="block break-words text-[var(--color-muted)]">
                    {carrierLabel(row.shipment)}{row.shipment.trackingCode && ' · ' + row.shipment.trackingCode}
                  </span>
                )}
                <TimeText row={row} />
              </span>
            </span>
          </Link>
          {(row.stage === 'CALL' || row.stage === 'REFUND') && (
            <a
              href={callHref(row.customerPhone)}
              aria-label={`Gọi ${row.customerName}`}
              className={`grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-hover)] ${focusRing}`}
            >
              <PhoneIcon width={26} height={26} />
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

function TimeText({ row }: { row: OrderRow }) {
  if (row.stage !== 'CALL')
    return (
      <span className="block text-[var(--color-muted)]">
        Đặt {formatOrderTime(row.createdAt)}
      </span>
    );
  const { text, isLong } = waitingTime(row.createdAt);
  return (
    <span
      className={cn(
        'block',
        isLong
          ? 'font-bold text-[var(--color-price)]'
          : 'text-[var(--color-muted)]'
      )}
    >
      {text}
    </span>
  );
}
