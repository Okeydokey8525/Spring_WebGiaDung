'use client';

import Link from 'next/link';
import { type FormEvent, useCallback, useState } from 'react';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { callButton, errorBox, focusRing, inputBox, outlineButton } from '@/features/admin/goods/components/styles';
import { formatVND } from '@/lib/format-currency';
import {
  exportPaymentChecks, fetchPaymentChecks, methodLabels, reconciliationLabels, recordPayment,
  type MatchStatus, type PaymentCheck, type ReconciliationFilters,
} from '../data/payment-reconciliation-api';
import { formatOrderTime } from '../model/order-words';

const matchColor: Record<MatchStatus, string> = {
  MATCHED: 'bg-emerald-100 text-emerald-900',
  UNRECEIVED: 'bg-amber-100 text-amber-950',
  UNVERIFIED: 'bg-amber-100 text-amber-950',
  FEE_PENDING: 'bg-slate-100 text-slate-800',
  CANCELLED: 'bg-slate-100 text-slate-800',
  SHORT: 'bg-rose-100 text-rose-900',
  OVER: 'bg-rose-100 text-rose-900',
  REFUND_DUE: 'bg-rose-100 text-rose-900',
};

const paymentLabels = {
  PENDING: 'Chờ thanh toán',
  PAID: 'Đã thanh toán',
  FAILED: 'Thanh toán lỗi',
  REFUNDED: 'Đã hoàn',
};

const orderLabels: Record<PaymentCheck['orderStatus'], string> = {
  PENDING: 'Đơn mới',
  CONFIRMED: 'Đã nhận đơn',
  PROCESSING: 'Đang chuẩn bị',
  SHIPPED: 'Đang giao',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
};

const money = (amount: number | null) => amount === null ? '—' : formatVND(amount);

export function PaymentReconciliation({ initialQuery, initialAwaitingCod }: {
  initialQuery: string; initialAwaitingCod: boolean;
}) {
  const empty = { q: initialQuery, method: initialAwaitingCod ? 'COD' : '', status: '', from: '', to: '',
    awaitingCod: initialAwaitingCod ? 'true' : '' };
  const [draft, setDraft] = useState<ReconciliationFilters>(empty);
  const [query, setQuery] = useState({ filters: empty, page: 0 });
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const load = useCallback(() => fetchPaymentChecks(query.filters, query.page), [query]);

  function filter(event: FormEvent) {
    event.preventDefault();
    setError('');
    setResult('');
    if (draft.from && draft.to && draft.from > draft.to) {
      setError('Ngày bắt đầu phải trước hoặc trùng ngày kết thúc.');
      return;
    }
    setQuery({ filters: { ...draft, q: draft.q.trim() }, page: 0 });
  }

  async function download() {
    setError('');
    setExporting(true);
    try {
      await exportPaymentChecks(query.filters);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa xuất được Excel.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <section aria-label="Các đơn cần đối chiếu" className="space-y-4">
      <form className="rounded-xl border border-[var(--color-border)] p-4" onSubmit={filter}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr_1fr_1fr]">
          <label>Mã đơn
            <input className={inputBox} type="search" maxLength={32} placeholder="Nhập mã đơn"
              value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} />
          </label>
          <label>Phương thức
            <select className={inputBox} value={draft.method} disabled={!!draft.awaitingCod}
              onChange={(e) => setDraft({ ...draft, method: e.target.value })}>
              <option value="">Tất cả</option>
              {Object.entries(methodLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>Kết quả đối soát
            <select className={inputBox} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>
              <option value="">Tất cả</option>
              {Object.entries(reconciliationLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>Từ ngày đặt
            <input className={inputBox} type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
          </label>
          <label>Đến ngày đặt
            <input className={inputBox} type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
          </label>
        </div>
        <label className="mt-3 flex min-h-10 w-fit items-center gap-2 font-medium">
          <input type="checkbox" className="size-5 accent-[var(--color-brand)]" checked={!!draft.awaitingCod}
            onChange={(e) => setDraft({ ...draft, awaitingCod: e.target.checked ? 'true' : '',
              method: e.target.checked ? 'COD' : draft.method })} />
          Đã giao, chờ tiền COD
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" className={callButton}>Lọc đơn</button>
          <button type="button" className={outlineButton} disabled={exporting} onClick={download}>
            {exporting ? 'Đang xuất…' : 'Xuất Excel'}
          </button>
        </div>
        <p className="mt-2 text-sm text-[var(--color-muted)]">Excel xuất toàn bộ đơn theo bộ lọc đã áp dụng.</p>
      </form>
      {error && <p className={errorBox} role="alert">{error}</p>}
      {result && <p className="rounded-lg bg-emerald-50 px-4 py-3 text-emerald-900" role="status">{result}</p>}
      <LoadGate load={load}>{(data) => {
        const pages = Math.max(1, Math.ceil(data.total / data.size));
        return (
          <div className="space-y-3">
            <p className="text-sm font-semibold">{data.total} đơn</p>
            {data.items.length === 0 && <p className="rounded-xl border p-4">Không có đơn khớp bộ lọc.</p>}
            {data.items.map((row) => (
              <PaymentRow key={row.id + '-' + row.revision} row={row} onSaved={(saved) => {
                setResult(`Đã lưu ${saved.orderNumber} · ${reconciliationLabels[saved.status]}`);
                const leftFilter = (query.filters.status && saved.status !== query.filters.status)
                  || (query.filters.awaitingCod && saved.paymentStatus === 'PAID');
                const page = leftFilter && data.items.length === 1
                  ? Math.max(0, query.page - 1) : query.page;
                setQuery({ ...query, page });
              }} />
            ))}
            {pages > 1 && (
              <nav aria-label="Trang đối soát" className="flex flex-wrap items-center gap-3">
                <button type="button" className={outlineButton} disabled={!data.page}
                  onClick={() => setQuery({ ...query, page: data.page - 1 })}>Trang trước</button>
                <span>{data.page + 1} / {pages}</span>
                <button type="button" className={outlineButton} disabled={data.page + 1 >= pages}
                  onClick={() => setQuery({ ...query, page: data.page + 1 })}>Trang sau</button>
              </nav>
            )}
          </div>
        );
      }}</LoadGate>
    </section>
  );
}

function PaymentRow({ row, onSaved }: { row: PaymentCheck; onSaved: (row: PaymentCheck) => void }) {
  const [editing, setEditing] = useState(false);
  const cod = row.method === 'COD';
  const canRecord = !cod || ['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(row.orderStatus);
  const paymentLabel = cod && row.paymentStatus === 'PAID' ? 'Đã nhận tiền COD' :
    cod && row.orderStatus === 'DELIVERED' && ['PENDING', 'FAILED'].includes(row.paymentStatus)
      ? 'Chờ tiền COD' : paymentLabels[row.paymentStatus];
  return (
    <article aria-label={row.orderNumber} className="rounded-xl border border-[var(--color-border)] bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Link className={`break-all font-bold text-[var(--color-brand)] underline ${focusRing}`}
            href={'/admin/orders/' + row.id}>{row.orderNumber}</Link>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            {methodLabels[row.method]} · {orderLabels[row.orderStatus]} · {formatOrderTime(row.createdAt)}
          </p>
          {(row.carrier || row.trackingCode) && (
            <p className="break-all text-sm">{[row.carrier, row.trackingCode].filter(Boolean).join(' · ')}</p>
          )}
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${matchColor[row.status]}`}>
          {reconciliationLabels[row.status]}
        </span>
      </div>
      <dl className="my-4 grid grid-cols-2 gap-3 rounded-lg bg-[var(--color-brand-soft)] p-3 sm:grid-cols-3 xl:grid-cols-6">
        {([
          ['Tổng đơn', row.orderTotal],
          ['Cần giữ sau hoàn', row.expectedNet],
          ['Thực nhận trước hoàn', row.received],
          ['Đã hoàn', row.refunded],
          ['Thực giữ sau hoàn', row.actualNet],
          ['Chênh lệch', row.difference],
        ] as const).map(([label, amount]) => (
          <div key={label}>
            <dt className="text-sm">{label}</dt>
            <dd className={`font-bold tabular-nums ${label === 'Chênh lệch' && amount ? 'text-rose-900' : ''}`}>
              {label === 'Chênh lệch' && amount !== null && amount > 0 ? '+' : ''}{money(amount)}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm text-[var(--color-muted)]">
          <p>Thanh toán trên đơn · {paymentLabel}</p>
          {row.recordedAt && <p>Lần ghi cuối · {row.recordedBy} · {formatOrderTime(row.recordedAt)}</p>}
          {row.reference && <p className="break-all">Mã tham chiếu · {row.reference}</p>}
        </div>
        {!canRecord && <p className="text-sm text-[var(--color-muted)]">Ghi tiền COD sau khi bàn giao.</p>}
        {canRecord && !editing && <button type="button" className={outlineButton} onClick={() => setEditing(true)}>
          {row.received === null ? (cod ? 'Ghi tiền COD thực nhận' : 'Ghi số thực nhận') : 'Sửa số thực nhận'}
        </button>}
      </div>
      {editing && <ReceiptForm row={row} onSaved={onSaved} close={() => setEditing(false)} />}
    </article>
  );
}

function ReceiptForm({ row, onSaved, close }: { row: PaymentCheck; onSaved: (row: PaymentCheck) => void; close: () => void }) {
  const [amount, setAmount] = useState(row.received === null ? '' : String(row.received));
  const [reference, setReference] = useState(row.reference ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!/^\d{1,15}$/.test(amount)) {
      setError('Nhập số tiền nguyên từ 0 đồng, tối đa 15 chữ số.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      onSaved(await recordPayment(row, Number(amount), reference));
      close();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được số thực nhận.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-3 border-t border-[var(--color-border)] pt-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Tổng tiền thực nhận trước hoàn (₫)
          <input className={inputBox} value={amount} inputMode="numeric" autoFocus required maxLength={15}
            aria-invalid={!!error} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label>Mã tham chiếu hoặc số bảng kê
          <input className={inputBox} value={reference} maxLength={150} onChange={(e) => setReference(e.target.value)} />
        </label>
      </div>
      <p className="text-sm text-[var(--color-muted)]">
        Nếu nhận nhiều lần, nhập tổng các lần đã nhận. Khoản hoàn đã ghi trên đơn được trừ tự động.
      </p>
      {row.method === 'COD' && row.orderStatus !== 'CANCELLED' && <p className="text-sm text-[var(--color-muted)]">
        Đơn được ghi nhận đã thu khi nhận đủ tổng tiền COD. Khoản thiếu hoặc thừa vẫn hiện ở cột chênh lệch.
      </p>}
      {error && <p className={errorBox} role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={callButton} disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu đối soát'}</button>
        <button type="button" className={outlineButton} onClick={close} disabled={saving}>Đóng</button>
      </div>
    </form>
  );
}
