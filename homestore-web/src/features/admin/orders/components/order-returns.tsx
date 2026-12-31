'use client';

import { useCallback, useRef, useState, type FormEvent } from 'react';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { errorBox, inputBox, mainButton, outlineButton } from '@/features/admin/goods/components/styles';
import { formatVND } from '@/lib/format-currency';
import { newRequestId } from '@/lib/utils/request-id';
import {
  cancelReturn, exchangeReturn, fetchReplacement, fetchReturns, inspectReturn, openReturn, refundReturn,
  type OrderReturns, type Replacement, type Returnable, type ReturnMode, type ReturnTicket,
} from '../data/order-returns-api';
import { hasOwnTitle } from '../model/order-words';
import { ConfirmDialog } from './confirm-dialog';

const modes: Record<ReturnMode, string> = { REFUND: 'Hoàn tiền', EXCHANGE: 'Đổi hàng' };
const stages: Record<ReturnTicket['status'], string> = {
  OPEN: 'Chờ kiểm hàng',
  INSPECTED: 'Đã kiểm hàng',
  COMPLETED: 'Đã xử lý xong',
  CANCELLED: 'Đã hủy phiếu',
};
const button = outlineButton + ' disabled:opacity-50';
const primary = mainButton + ' disabled:opacity-50';

function itemName(item: { productName: string; variantTitle: string }) {
  return hasOwnTitle(item.variantTitle, item.productName) ? item.productName + ' · ' + item.variantTitle : item.productName;
}

type Save = (work: () => Promise<OrderReturns>, message: string) => Promise<boolean>;

export function OrderReturnsPanel({ orderId }: { orderId: number }) {
  const load = useCallback(() => fetchReturns(orderId), [orderId]);
  return <section id="doi-tra" className="scroll-mt-6 rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-white p-4 sm:p-5">
    <h2 className="font-editorial text-2xl font-extrabold text-[var(--color-brand)]">Đổi trả theo món</h2>
    <LoadGate load={load}>{(initial) => <ReturnPanel orderId={orderId} initial={initial} />}</LoadGate>
  </section>;
}

function ReturnPanel({ orderId, initial }: { orderId: number; initial: OrderReturns }) {
  const [data, setData] = useState(initial);
  const [opening, setOpening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const running = useRef(false);
  const available = data.items.filter(({ remaining }) => remaining > 0);

  const save: Save = async (work, notice) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      setData(await work());
      setMessage(notice);
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Chưa lưu được phiếu.');
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return <div className="mt-3 grid gap-4">
    {data.refundedTotal > 0 && <p>Đã hoàn tiền hàng <strong>{formatVND(data.refundedTotal)}</strong></p>}
    {data.canOpen && available.length > 0 && !opening && (
      <button type="button" className={primary + ' justify-self-start'} disabled={busy}
        onClick={() => setOpening(true)}>Lập phiếu đổi trả</button>
    )}
    {available.length === 0 && <p>Toàn bộ số lượng trong đơn đã có trên các phiếu đổi trả.</p>}
    {opening && <OpenReturn orderId={orderId} rows={available} busy={busy} save={save} onClose={() => setOpening(false)} />}
    {data.tickets.map((ticket) => (
      <TicketCard key={ticket.id + ':' + ticket.status} orderId={orderId} ticket={ticket} busy={busy} save={save} />
    ))}
    {message && <p role="status" className="rounded-lg bg-[var(--color-brand-soft)] p-3">{message}</p>}
    {error && <div className={errorBox} role="alert">
      <p>{error}</p>
      <button type="button" disabled={busy} className={button + ' mt-2 bg-white'}
        onClick={() => save(() => fetchReturns(orderId), 'Đã tải lại các phiếu.')}>Tải lại các phiếu</button>
    </div>}
  </div>;
}

function OpenReturn({ orderId, rows, busy, save, onClose }: {
  orderId: number; rows: Returnable[]; busy: boolean; save: Save; onClose: () => void;
}) {
  const [mode, setMode] = useState<ReturnMode>('REFUND');
  const [reason, setReason] = useState('');
  const [counts, setCounts] = useState<Record<number, string>>({});
  const key = useRef<string | undefined>(undefined);
  const items = rows.flatMap(({ id, remaining }) => {
    const quantity = Number(counts[id] ?? 0);
    return quantity > 0 && Number.isInteger(quantity) && quantity <= remaining ? [{ orderItemId: id, quantity }] : [];
  });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!items.length) return;
    key.current ??= newRequestId();
    if (await save(() => openReturn(orderId, key.current!, mode, reason.trim(), items), 'Đã lập phiếu chờ kiểm hàng.')) onClose();
  };

  return <form onSubmit={submit} className="grid gap-3 rounded-lg border border-[var(--color-border)] p-3">
    <label className="grid gap-1 font-semibold">Cách xử lý
      <select value={mode} className={inputBox} disabled={busy} onChange={(event) => setMode(event.target.value as ReturnMode)}>
        <option value="REFUND">Hoàn tiền</option>
        <option value="EXCHANGE">Đổi hàng</option>
      </select>
    </label>
    <fieldset disabled={busy} className="min-w-0">
      <legend className="font-bold">Món và số lượng khách trả</legend>
      {rows.map((item) => <label key={item.id} className="mt-2 grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-2">
        <span className="min-w-0 break-words">{itemName(item)}<small className="block">{item.sku} · Còn trả được {item.remaining}/{item.purchased}</small></span>
        <input type="number" className={inputBox} min={0} max={item.remaining} step={1} inputMode="numeric"
          aria-label={'Số khách trả của ' + item.sku} value={counts[item.id] ?? '0'}
          onChange={(event) => setCounts({ ...counts, [item.id]: event.target.value })} />
      </label>)}
    </fieldset>
    <label className="grid gap-1 font-semibold">Lý do (nếu có)
      <input className={inputBox} value={reason} maxLength={400} disabled={busy} onChange={(event) => setReason(event.target.value)} />
    </label>
    <div className="flex flex-wrap gap-2">
      <button type="submit" className={primary} disabled={busy || !items.length}>Lưu phiếu chờ kiểm</button>
      <button type="button" className={button} disabled={busy} onClick={onClose}>Đóng</button>
    </div>
  </form>;
}

function TicketCard({ orderId, ticket, busy, save }: { orderId: number; ticket: ReturnTicket; busy: boolean; save: Save }) {
  return <article className="grid min-w-0 gap-3 rounded-xl border border-[var(--color-border)] p-4">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="font-bold">Phiếu #{ticket.id} · {modes[ticket.mode]}</h3>
      <p className="rounded-md bg-[var(--color-brand-soft)] px-2 py-1 text-sm font-semibold">{stages[ticket.status]}</p>
    </div>
    <p className="text-sm">{new Date(ticket.openedAt).toLocaleString('vi-VN')} · {ticket.openedBy}</p>
    {ticket.reason && <p className="break-words">{ticket.reason}</p>}
    <ul className="divide-y divide-[var(--color-border)]">
      {ticket.items.map((item) => <li key={item.orderItemId} className="break-words py-2">
        <p className="font-semibold">{itemName(item)}</p>
        <p className="text-sm">{item.sku} · Trả {item.quantity}
          {item.restockQuantity !== null && ' · Nhập lại ' + item.restockQuantity + ' · Ngoài tồn ' + (item.quantity - item.restockQuantity)}
          {item.replacementSku && ' · SKU đổi ' + item.replacementSku}</p>
      </li>)}
    </ul>
    {ticket.inspectedBy && <p className="text-sm">Kiểm bởi {ticket.inspectedBy}</p>}
    {ticket.status === 'OPEN' && <Inspect orderId={orderId} ticket={ticket} save={save} busy={busy} />}
    {ticket.status === 'INSPECTED' && (ticket.mode === 'REFUND'
      ? <Refund orderId={orderId} ticket={ticket} busy={busy} save={save} />
      : <Exchange orderId={orderId} ticket={ticket} busy={busy} save={save} />)}
    {ticket.status === 'COMPLETED' && <p className="font-medium">
      {ticket.refundAmount === null ? 'Đã xuất hàng đổi' : 'Đã ghi nhận hoàn ' + formatVND(ticket.refundAmount)}
      {ticket.completedBy && ' · ' + ticket.completedBy}
    </p>}
  </article>;
}

function Inspect({ orderId, ticket, busy, save }: { orderId: number; ticket: ReturnTicket; busy: boolean; save: Save }) {
  const [values, setValues] = useState<Record<number, string>>({});
  const [confirm, setConfirm] = useState<'inspect' | 'cancel' | null>(null);
  const items = ticket.items.map(({ orderItemId }) => ({ orderItemId, quantity: Number(values[orderItemId] ?? 0) }));
  const count = items.reduce((total, { quantity }) => total + quantity, 0);
  const returned = ticket.items.reduce((total, { quantity }) => total + quantity, 0);
  return <>
    <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); if (!busy) setConfirm('inspect'); }}>
      <fieldset disabled={busy} className="min-w-0">
        <legend className="font-bold">Đã kiểm hàng, số có thể bán lại</legend>
        {ticket.items.map((item) => <label key={item.orderItemId} className="mt-2 grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-2">
          <span className="min-w-0 break-words">{item.sku} · tối đa {item.quantity}</span>
          <input type="number" className={inputBox} min={0} max={item.quantity} step={1} required inputMode="numeric"
            aria-label={'Số nhập lại của ' + item.sku} value={values[item.orderItemId] ?? '0'}
            onChange={(event) => setValues({ ...values, [item.orderItemId]: event.target.value })} />
        </label>)}
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <button className={primary} disabled={busy}>Xác nhận kiểm hàng</button>
        <button type="button" className={button} disabled={busy} onClick={() => setConfirm('cancel')}>Hủy phiếu</button>
      </div>
    </form>
    {confirm && <ConfirmDialog
      title={confirm === 'inspect' ? 'Ghi kết quả kiểm hàng?' : 'Hủy phiếu đổi trả?'}
      confirmLabel={confirm === 'inspect' ? 'Ghi kết quả và cập nhật kho' : 'Xác nhận hủy phiếu'}
      onClose={() => setConfirm(null)}
      onConfirm={() => {
        if (confirm === 'inspect') void save(() => inspectReturn(orderId, ticket.id, items), 'Đã ghi kết quả kiểm hàng.');
        else void save(() => cancelReturn(orderId, ticket.id), 'Đã hủy phiếu.');
      }}
    >
      {confirm === 'inspect'
        ? <p>Nhập lại {count} trên {returned} món theo SKU đã bán. {returned - count} món nằm ngoài tồn bán được.</p>
        : <p>Số lượng của phiếu sẽ được mở lại để lập phiếu mới khi cần.</p>}
    </ConfirmDialog>}
  </>;
}

function Refund({ orderId, ticket, busy, save }: { orderId: number; ticket: ReturnTicket; busy: boolean; save: Save }) {
  const [amount, setAmount] = useState('');
  const [confirm, setConfirm] = useState(false);
  const limit = ticket.refundLimit;
  if (limit === null) {
    return <p className={errorBox}>Phiếu đã kiểm hàng. Ghi nhận đủ tiền COD trong Đối soát để tiếp tục hoàn tiền.</p>;
  }
  return <>
    <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); if (!busy) setConfirm(true); }}>
      {limit > 0 ? <>
        <p>Tối đa <strong>{formatVND(limit)}</strong> tiền hàng của phiếu. Ghi nhận sau khi shop đã trả khách.</p>
        <label className="grid gap-1 font-semibold">Số tiền đã hoàn
          <input className={inputBox} type="number" inputMode="numeric" min={1} max={limit} step={1} required
            value={amount} disabled={busy} onChange={(event) => setAmount(event.target.value)} />
        </label>
      </> : <p>Phiếu này không có tiền hàng để hoàn.</p>}
      <button className={primary + ' justify-self-start'} disabled={busy}>
        {limit > 0 ? 'Ghi nhận hoàn tiền' : 'Xác nhận không có khoản hoàn'}
      </button>
    </form>
    {confirm && <ConfirmDialog title={limit > 0 ? 'Đã trả tiền cho khách?' : 'Kết thúc phiếu này?'}
      confirmLabel="Xác nhận" onClose={() => setConfirm(false)}
      onConfirm={() => save(() => refundReturn(orderId, ticket.id, limit > 0 ? Number(amount) : 0), 'Đã xử lý phiếu hoàn tiền.')}>
      <p>{limit > 0 ? 'Ghi nhận shop đã hoàn ' + formatVND(Number(amount)) + ' cho khách.' : 'Phiếu sẽ kết thúc với khoản hoàn 0 đ.'}</p>
    </ConfirmDialog>}
  </>;
}

function Exchange({ orderId, ticket, busy, save }: { orderId: number; ticket: ReturnTicket; busy: boolean; save: Save }) {
  const [skus, setSkus] = useState(() => Object.fromEntries(ticket.items.map((item) => [item.orderItemId, item.sku])));
  const [confirm, setConfirm] = useState(false);
  const items = ticket.items.map(({ orderItemId }) => ({ orderItemId, sku: skus[orderItemId].trim() }));
  return <>
    <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); if (!busy) setConfirm(true); }}>
      <p>Chọn SKU thay thế cho mỗi dòng. Hệ thống trừ kho khi xác nhận đã xuất hàng đổi.</p>
      <fieldset disabled={busy} className="grid min-w-0 gap-3">
        <legend className="sr-only">SKU để đổi hàng</legend>
        {ticket.items.map((item) => (
          <ReplacementField key={item.orderItemId} orderId={orderId} original={item.sku} quantity={item.quantity}
            value={skus[item.orderItemId]} onChange={(sku) => setSkus({ ...skus, [item.orderItemId]: sku })} />
        ))}
      </fieldset>
      <button className={primary + ' justify-self-start'} disabled={busy || items.some(({ sku }) => !sku)}>Xác nhận đã xuất hàng đổi</button>
    </form>
    {confirm && <ConfirmDialog title="Đã xuất hàng thay thế?" confirmLabel="Xuất kho và hoàn tất đổi"
      onClose={() => setConfirm(false)}
      onConfirm={() => save(() => exchangeReturn(orderId, ticket.id, items), 'Đã xuất hàng đổi và cập nhật tồn.')}>
      <ul>{items.map((item, index) => <li key={item.orderItemId}>SKU {item.sku} ×{ticket.items[index].quantity}</li>)}</ul>
    </ConfirmDialog>}
  </>;
}

function ReplacementField({ orderId, original, quantity, value, onChange }: {
  orderId: number; original: string; quantity: number; value: string; onChange: (value: string) => void;
}) {
  const [found, setFound] = useState<{ queried: string; item: Replacement } | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const check = async () => {
    const sku = value.trim();
    setPending(true);
    setError('');
    setFound(null);
    try { setFound({ queried: sku, item: await fetchReplacement(orderId, sku) }); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Chưa tìm được SKU.'); }
    finally { setPending(false); }
  };
  return <div className="grid gap-1">
    <div className="flex flex-wrap items-end gap-2">
      <label className="grid min-w-0 flex-1 basis-40 gap-1 font-semibold">
        SKU đổi cho {original} ×{quantity}
        <input required maxLength={80} className={inputBox} value={value} disabled={pending}
          onChange={(event) => { onChange(event.target.value); setError(''); setFound(null); }} />
      </label>
      <button type="button" className={button} disabled={pending || !value.trim()}
        onClick={check}>{pending ? 'Đang kiểm…' : 'Kiểm tra SKU'}</button>
    </div>
    {found?.queried === value.trim() && <p role="status">{itemName(found.item)} · Còn {found.item.available}
      {found.item.available < quantity && ' · Chưa đủ hàng để đổi'}</p>}
    {error && <p role="alert" className="text-[var(--color-price)]">{error}</p>}
  </div>;
}
