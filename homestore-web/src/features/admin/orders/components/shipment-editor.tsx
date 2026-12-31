'use client';

import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';
import type { Order } from '@/features/order/model/order';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { errorBox, mainButton, outlineButton } from '@/features/admin/goods/components/styles';
import { fetchShipment, saveShipments } from '../data/order-board-api';
import { carrierLabel, packingHref, shipmentLine, type Shipment } from '../model/shipment';
import { ConfirmDialog } from './confirm-dialog';
import { ShipmentFields } from './shipment-fields';

export function ShipmentEditor({ order, busy, onSent }: {
  order: Order;
  busy: boolean;
  onSent: () => void;
}) {
  const load = useCallback(() => fetchShipment(order.id), [order.id]);
  return <LoadGate load={load}>{(shipment) => <ShipmentForm order={order} initial={shipment} busy={busy} onSent={onSent} />}</LoadGate>;
}

function ShipmentForm({ order, initial, busy, onSent }: {
  order: Order;
  initial: Shipment;
  busy: boolean;
  onSent: () => void;
}) {
  const [shipment, setShipment] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const requestId = useRef<string | null>(null);
  const running = useRef(false);
  const editable = order.orderStatus !== 'DELIVERED' && order.orderStatus !== 'CANCELLED';
  const ready = order.orderStatus === 'CONFIRMED' || order.orderStatus === 'PROCESSING';
  const unpaid = order.paymentMethod === 'BANK_TRANSFER' && order.paymentStatus !== 'PAID';
  const changed = saved.carrier !== shipment.carrier || saved.carrierName !== shipment.carrierName
    || saved.trackingCode !== shipment.trackingCode;

  const lineFor = (handover: boolean) => {
    if (handover && !order.shippingFeeConfirmed) throw new Error('Chốt phí giao trước khi bàn giao.');
    return shipmentLine(order.id, shipment, handover || order.orderStatus === 'SHIPPED');
  };
  const openConfirm = () => {
    try {
      lineFor(true);
      setError('');
      setConfirm(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Kiểm tra thông tin giao hàng.');
    }
  };
  const save = async (handover: boolean) => {
    if (running.current || busy) return;
    running.current = true;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const line = lineFor(handover);
      if (handover) requestId.current ??= crypto.randomUUID();
      await saveShipments([line], handover ? requestId.current : null, handover && unpaid);
      const updated = await fetchShipment(order.id);
      setSaved(updated);
      setShipment(updated);
      setNotice('Đã lưu thông tin giao hàng.');
      if (handover) onSent();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được thông tin giao hàng.');
    } finally {
      running.current = false;
      setSaving(false);
    }
  };

  return <section className="grid gap-3 rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-white p-4">
    <h2 className="text-xl font-bold text-[var(--color-brand)]">Vận đơn và phiếu đóng gói</h2>
    {editable ? <fieldset disabled={busy || saving} className="min-w-0">
      <ShipmentFields value={shipment} onChange={(next) => { setShipment(next); setNotice(''); }} />
    </fieldset> : <p>{carrierLabel(saved)} · {saved.trackingCode ?? 'Chưa lưu mã'}</p>}
    {changed && <p className="text-sm">Lưu thông tin trước khi in nếu muốn mã mới xuất hiện trên phiếu.</p>}
    <div className="flex flex-wrap gap-2">
      {editable && <button type="button" disabled={busy || saving || !changed} className={outlineButton + ' disabled:opacity-50'}
        onClick={() => save(false)}>{saving ? 'Đang lưu…' : 'Lưu vận đơn'}</button>}
      {order.orderStatus !== 'CANCELLED' && <Link href={packingHref([order.id])} className={outlineButton}>In phiếu đóng gói</Link>}
      {ready && <button type="button" disabled={busy || saving} onClick={openConfirm} className={mainButton + ' disabled:opacity-50'}>
        Xác nhận bàn giao
      </button>}
    </div>
    {saved.batch && <Link href={packingHref(saved.batch)} className="w-fit font-medium underline">Xem cả đợt bàn giao</Link>}
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert" className={errorBox}>{error}</p>}
    {confirm && <ConfirmDialog title="Đã bàn giao kiện hàng?" confirmLabel={unpaid ? 'Chưa nhận tiền, vẫn bàn giao' : 'Đã bàn giao'}
      onClose={() => setConfirm(false)} onConfirm={() => save(true)}>
      <p>Đơn {order.orderNumber} sẽ chuyển sang Đang giao.</p>
      {unpaid && <p>Đơn chuyển khoản này chưa ghi nhận tiền.</p>}
    </ConfirmDialog>}
  </section>;
}
