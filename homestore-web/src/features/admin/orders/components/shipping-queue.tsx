'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { errorBox, mainButton, outlineButton } from '@/features/admin/goods/components/styles';
import { saveShipments, type OrderRow } from '../data/order-board-api';
import { carrierLabel, packingHref, shipmentLine, type Carrier, type Shipment } from '../model/shipment';
import { ConfirmDialog } from './confirm-dialog';
import { CarrierPicker, ShipmentFields } from './shipment-fields';

type QueueProps = { rows: OrderRow[]; refresh: () => Promise<void> };
const maxBatch = 30;

export function ShippingQueue({ rows, refresh }: QueueProps) {
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [editing, setEditing] = useState<OrderRow[] | null>(null);
  const [result, setResult] = useState<{ ids: number[]; batch: string | null } | null>(null);
  const visible = rows.filter(({ id }) => selected.has(id));
  const count = visible.length;
  const pick = (id: number, checked: boolean) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked && next.size < maxBatch) next.add(id);
      if (!checked) next.delete(id);
      return next;
    });
  };
  return <section className="mt-4 grid gap-4" aria-label="Gom đơn chờ gửi">
    {result && <div className="flex flex-wrap items-center gap-3 rounded-lg bg-[var(--color-brand-soft)] p-3" role="status">
      <span>{result.batch ? 'Đã bàn giao' : 'Đã lưu vận đơn'} {result.ids.length} đơn.</span>
      <Link className="font-semibold underline" href={packingHref(result.batch ?? result.ids)}>In phiếu các đơn vừa xử lý</Link>
    </div>}
    {editing ? <BatchEditor rows={editing} onClose={() => setEditing(null)}
      onDone={async (ids, batch) => {
        setEditing(null);
        setSelected(new Set());
        setResult({ ids, batch });
        await refresh();
      }} />
      : rows.length > 0 && <>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={outlineButton} onClick={() => setSelected(new Set(rows.slice(0, maxBatch).map(({ id }) => id)))}>
            Chọn {Math.min(maxBatch, rows.length)} đơn đầu
          </button>
          {count > 0 && <>
            <button type="button" className={outlineButton} onClick={() => setSelected(new Set())}>Bỏ chọn</button>
            <Link href={packingHref(visible.map(({ id }) => id))} className={outlineButton}>In {count} phiếu đã chọn</Link>
            <button type="button" className={mainButton} onClick={() => setEditing(visible)}>Chuẩn bị {count} đơn</button>
          </>}
        </div>
        <ul className="divide-y divide-[var(--color-border)] rounded-lg border border-[var(--color-border)]">
          {rows.map((row) => <li key={row.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 p-3">
            <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg bg-[var(--color-brand-soft)]">
              <input type="checkbox" className="size-5 accent-[var(--color-brand)]" checked={selected.has(row.id)}
                disabled={count >= maxBatch && !selected.has(row.id)} aria-label={'Chọn đơn ' + row.orderNumber}
                onChange={(event) => pick(row.id, event.target.checked)} />
            </label>
            <div className="grid min-w-0 gap-1 break-words sm:grid-cols-2">
              <div>
                <Link href={'/admin/orders/' + row.id} className="font-bold underline">{row.orderNumber} · {row.customerName}</Link>
                <p>{[row.ward, row.province].filter(Boolean).join(', ')}</p>
              </div>
              <div>
                <p className="line-clamp-2">{row.goods}</p>
                <p className="text-sm">{carrierLabel(row.shipment)}{row.shipment.trackingCode && ' · ' + row.shipment.trackingCode}</p>
              </div>
            </div>
          </li>)}
        </ul>
      </>}
  </section>;
}

function BatchEditor({ rows, onClose, onDone }: {
  rows: OrderRow[];
  onClose: () => void;
  onDone: (ids: number[], batch: string | null) => Promise<void>;
}) {
  const [drafts, setDrafts] = useState(() => Object.fromEntries(rows.map((row) => [row.id, row.shipment])) as Record<number, Shipment>);
  const [common, setCommon] = useState<Carrier | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const running = useRef(false);
  const requestId = useRef<string | null>(null);
  const unpaid = rows.filter((row) => row.paymentMethod === 'BANK_TRANSFER' && row.paymentStatus !== 'PAID');
  const ids = rows.map(({ id }) => id);
  const linesFor = (handover: boolean) => rows.map((row) => {
    try {
      if (handover && !row.shippingFeeConfirmed) throw new Error('Chưa chốt phí giao.');
      return shipmentLine(row.id, drafts[row.id], handover);
    } catch (cause) {
      throw new Error(row.orderNumber + ' · ' + (cause instanceof Error ? cause.message : 'Kiểm tra vận đơn.'));
    }
  });
  const save = async (handover: boolean) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      const lines = linesFor(handover);
      if (handover) requestId.current ??= crypto.randomUUID();
      const batch = handover ? requestId.current : null;
      await saveShipments(lines, batch, handover && unpaid.length > 0);
      await onDone(ids, batch);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa xử lý được lô đơn.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return <div className="grid gap-4 rounded-xl border-2 border-[var(--color-border-strong)] p-4">
    <h2 className="text-xl font-bold">Chuẩn bị {rows.length} đơn</h2>
    <fieldset disabled={busy} className="flex flex-wrap items-end gap-2">
      <CarrierPicker label="Hãng giao dùng chung" value={common} onChange={setCommon} />
      <button type="button" disabled={!common || common === 'OTHER'} className={outlineButton + ' disabled:opacity-50'}
        onClick={() => common && setDrafts((values) => Object.fromEntries(rows.map(({ id }) => [
          id, {
            ...values[id], carrier: common, carrierName: null,
            trackingCode: values[id].carrier === common ? values[id].trackingCode : null,
          },
        ])))}>Gán hãng cho cả lô</button>
    </fieldset>
    {common === 'OTHER' && <p>Chọn “Hãng khác” ở từng đơn để nhập tên hãng.</p>}
    <div className="grid gap-3">
      {rows.map((row) => <fieldset key={row.id} disabled={busy} className="min-w-0 rounded-lg border border-[var(--color-border)] p-3">
        <legend className="max-w-full break-words px-1 font-semibold">{row.orderNumber} · {row.customerName}</legend>
        <ShipmentFields value={drafts[row.id]} onChange={(next) => setDrafts((current) => ({ ...current, [row.id]: next }))} />
      </fieldset>)}
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={busy} className={outlineButton} onClick={() => save(false)}>Lưu vận đơn cả lô</button>
      <button type="button" disabled={busy} className={mainButton} onClick={() => {
        try {
          linesFor(true);
          setError('');
          setConfirm(true);
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : 'Kiểm tra những đơn đang chọn.');
        }
      }}>Xác nhận bàn giao {rows.length} đơn</button>
      <button type="button" disabled={busy} className={outlineButton} onClick={onClose}>Quay lại danh sách chọn</button>
    </div>
    {busy && <p role="status">Đang lưu…</p>}
    {error && <p role="alert" className={errorBox}>{error}</p>}
    {confirm && <ConfirmDialog title={'Đã bàn giao ' + rows.length + ' đơn?'}
      confirmLabel={unpaid.length ? 'Vẫn bàn giao cả lô' : 'Đã bàn giao cả lô'}
      onClose={() => setConfirm(false)} onConfirm={() => save(true)}>
      <p>Các đơn trong lô sẽ chuyển sang Đang giao.</p>
      {unpaid.length > 0 && <p>{unpaid.length} đơn chuyển khoản chưa ghi nhận tiền. Chỉ xác nhận nếu đã quyết định gửi các đơn này.</p>}
    </ConfirmDialog>}
  </div>;
}
