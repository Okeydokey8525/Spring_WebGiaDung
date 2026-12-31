'use client';

import { useRef, useState } from 'react';
import { errorBox, inputBox, mainButton } from '@/features/admin/goods/components/styles';
import type { Order } from '@/features/order/model/order';
import {
  type FailedDelivery,
  type InspectionLine,
  inspectFailedDelivery,
  receiveFailedDelivery,
} from '../data/failed-delivery-api';
import { formatOrderTime, itemName } from '../model/order-words';
import { ConfirmDialog } from './confirm-dialog';

type Counts = { sellableQuantity: string; damagedQuantity: string };
const emptyCounts: Counts = { sellableQuantity: '', damagedQuantity: '' };
const heading = 'text-xl font-bold text-[var(--color-brand)]';

export function FailedDeliveryPanel({ order, failure, onChange }: {
  order: Order;
  failure: FailedDelivery;
  onChange: (failure: FailedDelivery) => void;
}) {
  const [draft, setDraft] = useState<Record<number, Counts>>({});
  const [note, setNote] = useState('');
  const [confirmation, setConfirmation] = useState<InspectionLine[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const running = useRef(false);

  const save = async (action: () => Promise<FailedDelivery>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      onChange(await action());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được hàng hoàn. Thử lại.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  const preview = () => {
    setError('');
    const lines = [];
    for (const item of order.items) {
      const counts = draft[item.id] ?? emptyCounts;
      const sellableQuantity = Number(counts.sellableQuantity);
      const damagedQuantity = Number(counts.damagedQuantity);
      if (sellableQuantity + damagedQuantity > item.quantity) {
        setError(`Số lượng còn bán được và hàng hỏng vượt số đã gửi của SKU ${item.sku}.`);
        return;
      }
      lines.push({ orderItemId: item.id, sellableQuantity, damagedQuantity });
    }
    setConfirmation(lines);
  };

  const lineById = new Map(failure.items.map((line) => [line.orderItemId, line]));

  return (
    <section aria-label="Kiểm hàng hoàn" className="grid min-w-0 gap-3 rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-white p-4">
      <h2 className={heading}>{failure.inspectedAt ? 'Đã kiểm hàng hoàn' : failure.receivedAt ? 'Kiểm từng món hàng hoàn' : 'Chờ hàng hoàn về'}</h2>
      <ul className="grid gap-1 text-sm text-[var(--color-muted)]">
        <li>Báo giao thất bại {formatOrderTime(failure.reportedAt)} · {failure.reportedBy}</li>
        {failure.receivedAt && <li>Đã nhận hàng {formatOrderTime(failure.receivedAt)} · {failure.receivedBy}</li>}
        {failure.inspectedAt && <li>Đã kiểm hàng {formatOrderTime(failure.inspectedAt)} · {failure.inspectedBy}</li>}
      </ul>

      {!failure.receivedAt && (
        <>
          <p>Xác nhận khi kiện hàng đã về tới shop. Tồn kho sẽ được cập nhật sau khi kiểm từng món.</p>
          <button type="button" disabled={busy} className={mainButton} onClick={() => save(() => receiveFailedDelivery(order.id))}>
            Xác nhận hàng đã về
          </button>
        </>
      )}

      {failure.receivedAt && !failure.inspectedAt && (
        <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); preview(); }}>
          <p>Nhập số còn bán được và số hàng hỏng đã nhận của từng SKU, kể cả khi bằng 0. Phần chênh so với số đã gửi được ghi là hàng thiếu.</p>
          {order.items.map((item) => {
            const counts = draft[item.id] ?? emptyCounts;
            const missing = item.quantity - Number(counts.sellableQuantity) - Number(counts.damagedQuantity);
            return (
              <fieldset key={item.id} className="min-w-0 rounded-[var(--radius-control)] border border-[var(--color-border)] px-3 pb-3">
                <legend className="max-w-full break-words px-1 font-bold">{itemName(item)}</legend>
                <p className="break-words text-sm">SKU {item.sku} · Đã gửi {item.quantity}</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className="min-w-0 text-sm font-medium">
                    Còn bán được
                    <input type="number" min={0} max={item.quantity} step={1} required inputMode="numeric"
                      aria-label={`Còn bán được của ${item.sku}`} value={counts.sellableQuantity}
                      className={`${inputBox} mt-1 w-full`}
                      onChange={(event) => setDraft({ ...draft, [item.id]: { ...counts, sellableQuantity: event.target.value } })} />
                  </label>
                  <label className="min-w-0 text-sm font-medium">
                    Hàng hỏng
                    <input type="number" min={0} max={item.quantity} step={1} required inputMode="numeric"
                      aria-label={`Hàng hỏng của ${item.sku}`} value={counts.damagedQuantity}
                      className={`${inputBox} mt-1 w-full`}
                      onChange={(event) => setDraft({ ...draft, [item.id]: { ...counts, damagedQuantity: event.target.value } })} />
                  </label>
                </div>
                {counts.sellableQuantity !== '' && counts.damagedQuantity !== '' && (
                  <p className="mt-2 text-sm">{missing >= 0 ? `Thiếu ${missing}` : 'Số hàng về vượt số đã gửi.'}</p>
                )}
              </fieldset>
            );
          })}
          <label className="grid gap-1 text-sm font-medium">
            Ghi chú kiểm hàng
            <textarea rows={2} maxLength={400} className={inputBox} value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          <button type="submit" disabled={busy} className={mainButton}>Chốt kiểm hàng</button>
        </form>
      )}

      {failure.inspectedAt && (
        <>
          <ul className="grid gap-2">
            {order.items.map((item) => {
              const line = lineById.get(item.id);
              if (!line) return null;
              return (
                <li key={item.id} className="break-words rounded-[var(--radius-control)] bg-[var(--color-surface-subtle)] px-3 py-2">
                  <strong>{itemName(item)}</strong>
                  <p className="text-sm">SKU {item.sku} · Đã gửi {item.quantity}</p>
                  <p className="mt-1">Đã nhập lại {line.sellableQuantity} · Hàng hỏng {line.damagedQuantity} · Thiếu {item.quantity - line.sellableQuantity - line.damagedQuantity}</p>
                </li>
              );
            })}
          </ul>
          {failure.note && <p className="whitespace-pre-wrap break-words text-sm">{failure.note}</p>}
        </>
      )}

      {error && <p role="alert" className={errorBox}>{error}</p>}
      {confirmation && (
        <ConfirmDialog title="Chốt kết quả kiểm hàng?" confirmLabel="Xác nhận kết quả"
          onClose={() => setConfirmation(null)}
          onConfirm={() => save(() => inspectFailedDelivery(order.id, confirmation, note))}>
          Nhập lại {confirmation.reduce((sum, line) => sum + line.sellableQuantity, 0)} món còn bán được.
          Hàng hỏng và hàng thiếu được ghi riêng trên đơn.
        </ConfirmDialog>
      )}
    </section>
  );
}
