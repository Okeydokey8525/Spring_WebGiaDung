'use client';

import { useCallback, useRef, useState, type FormEvent } from 'react';
import { ConfirmDialog } from '@/features/admin/orders/components/confirm-dialog';
import { localKey } from '@/lib/utils/local-key';
import { newRequestId } from '@/lib/utils/request-id';
import { confirmCount, fetchCountHistory, previewCount, type CountRow } from '../data/purchase-stock-api';
import { IMPORT_LIMIT, importInteger } from '../model/goods-import';
import { LoadGate } from './load-gate';
import { errorBox, inputBox, mainButton, outlineButton } from './styles';

const blank = { sku: '', counted: '' };
const showDiff = (quantity: number) => quantity > 0 ? '+' + quantity : String(quantity);

export function WarehouseCounts({ initialSkus }: { initialSkus: string[] }) {
  const [rows, setRows] = useState(() => (initialSkus.length ? initialSkus : [''])
    .map((sku) => ({ key: localKey(), sku, counted: '' })));
  const [note, setNote] = useState('');
  const [preview, setPreview] = useState<CountRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [confirmed, setConfirmed] = useState('');
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'form' | 'history'>('form');
  const code = useRef('');
  const running = useRef(false);

  function resetPreview() {
    setPreview([]);
    setError('');
    code.current = '';
  }

  function change(key: string, name: 'sku' | 'counted', value: string) {
    setRows((current) => current.map((row) => row.key === key ? { ...row, [name]: value } : row));
    resetPreview();
  }

  async function check(event: FormEvent) {
    event.preventDefault();
    if (running.current || confirmed) return;
    resetPreview();
    const list = rows.map((row) => ({ sku: row.sku.trim(), counted: importInteger(row.counted) }));
    if (list.some(({ sku, counted }) => !sku || !Number.isInteger(counted) || counted < 0 || counted > 1_000_000)) {
      setError('Mỗi dòng cần một SKU và số đếm nguyên từ 0 đến 1.000.000.');
      return;
    }
    running.current = true;
    setBusy(true);
    try {
      setPreview(await previewCount(list));
      code.current = newRequestId();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa xem được chênh lệch.');
    } finally {
      setBusy(false);
      running.current = false;
    }
  }

  async function save() {
    if (running.current || !code.current || !preview.length || !preview.every((row) => row.canConfirm)) return;
    setAsking(false);
    running.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await confirmCount(code.current, note, preview);
      setConfirmed(result.code);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được phiếu kiểm.');
    } finally {
      setBusy(false);
      running.current = false;
    }
  }

  const adjustments = preview.filter((row) => row.difference !== 0).length;
  return (
    <section aria-label="Kiểm kê tồn thực tế" className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={mode === 'form' ? mainButton : outlineButton}
          aria-pressed={mode === 'form'} onClick={() => setMode('form')}>Lập phiếu kiểm</button>
        <button type="button" className={mode === 'history' ? mainButton : outlineButton}
          aria-pressed={mode === 'history'} onClick={() => setMode('history')}>Lịch sử kiểm kê</button>
      </div>
      {mode === 'history' ? <CountHistory initialQuery={confirmed} /> : (
        <>
          <p>Nhập toàn bộ số món đếm được của SKU, kể cả hàng đang để riêng cho đơn. Nhập 0 nếu đã kiểm và hết hàng.</p>
          <form onSubmit={check} className="grid max-w-3xl gap-3">
            {rows.map((row, index) => (
              <div key={row.key} className="grid gap-2 rounded-xl border border-[var(--color-border)] p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <label>SKU
                  <input aria-label={'SKU dòng ' + (index + 1)} className={inputBox} required maxLength={80}
                    disabled={busy || !!confirmed} value={row.sku} onChange={(e) => change(row.key, 'sku', e.target.value)} />
                </label>
                <label>Số đếm thực tế
                  <input aria-label={'Số đếm thực tế dòng ' + (index + 1)} className={inputBox} required inputMode="numeric"
                    disabled={busy || !!confirmed} value={row.counted} onChange={(e) => change(row.key, 'counted', e.target.value)} />
                </label>
                {rows.length > 1 && <button type="button" className={outlineButton} disabled={busy || !!confirmed}
                  aria-label={'Bỏ dòng ' + (index + 1)} onClick={() => {
                    setRows((current) => current.filter(({ key }) => key !== row.key)); resetPreview();
                  }}>Bỏ dòng</button>}
              </div>
            ))}
            {!confirmed && <div className="flex flex-wrap gap-2">
              <button className={outlineButton} type="button" disabled={busy || rows.length >= IMPORT_LIMIT} onClick={() => {
                setRows((current) => [...current, { key: localKey(), ...blank }]); resetPreview();
              }}>Thêm SKU</button>
              <button className={mainButton} disabled={busy}>{busy ? 'Đang xử lý…' : 'Xem chênh lệch'}</button>
            </div>}
          </form>
          {error && <p role="alert" className={errorBox}>{error}</p>}
          {!!preview.length && <div className="grid max-w-3xl gap-3" aria-label="Chênh lệch kiểm kê">
            <h2 className="font-bold">Chênh lệch kiểm kê</h2>
            {preview.map((row) => (
              <article key={row.sku} className="grid gap-2 rounded-xl border border-[var(--color-border)] p-3">
                <strong>{row.sku} · {row.product} · {row.kind}</strong>
                <dl className="grid grid-cols-2 gap-2 rounded-lg bg-[var(--color-brand-soft)] p-2 sm:grid-cols-4">
                  <div><dt>Tồn sổ</dt><dd className="font-bold">{row.before}</dd></div>
                  <div><dt>Đang giữ</dt><dd className="font-bold">{row.reserved}</dd></div>
                  <div><dt>Đếm thực tế</dt><dd className="font-bold">{row.counted}</dd></div>
                  <div><dt>Chênh lệch</dt><dd className={row.difference < 0 ? 'font-bold text-rose-800' : 'font-bold'}>
                    {showDiff(row.difference)}
                  </dd></div>
                </dl>
                {!row.canConfirm && <p className={errorBox}>Số đếm thấp hơn lượng đang giữ. Xử lý lượng giữ trước khi điều chỉnh.</p>}
              </article>
            ))}
            {!confirmed && <label>Ghi chú kiểm kê
              <textarea className={inputBox} maxLength={300} rows={2} value={note} disabled={busy}
                onChange={(e) => setNote(e.target.value)} />
            </label>}
            {confirmed ? (
              <div className="flex flex-wrap items-center gap-3">
                <p role="status" className="font-bold">Đã lưu phiếu kiểm. Số SKU điều chỉnh {adjustments}.</p>
                <button type="button" className={outlineButton} onClick={() => setMode('history')}>Xem phiếu đã lưu</button>
                <button type="button" className={outlineButton} onClick={() => {
                  setConfirmed(''); setNote(''); setRows([{ key: localKey(), ...blank }]); resetPreview();
                }}>Lập phiếu mới</button>
              </div>
            ) : (
              <button type="button" className={mainButton + ' w-fit'} disabled={busy || !preview.every((row) => row.canConfirm)}
                onClick={() => setAsking(true)}>Xác nhận kiểm kê</button>
            )}
          </div>}
          {asking && <ConfirmDialog title="Ghi kết quả kiểm kê" confirmLabel="Lưu phiếu kiểm và ghi tồn"
            onClose={() => setAsking(false)} onConfirm={save}>
            <p>Ghi phiếu cho {preview.length} SKU và điều chỉnh {adjustments} SKU theo số đã đếm.</p>
          </ConfirmDialog>}
        </>
      )}
    </section>
  );
}

function CountHistory({ initialQuery }: { initialQuery: string }) {
  const [typed, setTyped] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [page, setPage] = useState(0);
  const load = useCallback(() => fetchCountHistory(query, page), [query, page]);

  return <>
    <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); setQuery(typed.trim()); setPage(0); }}>
      <label>Mã phiếu kiểm hoặc SKU
        <input className={inputBox} type="search" value={typed} maxLength={80} onChange={(e) => setTyped(e.target.value)} />
      </label>
      <button className={outlineButton}>Tra phiếu kiểm</button>
    </form>
    <LoadGate key={JSON.stringify([query, page])} load={load}>{(rows) => (
      <>
        {!rows.length && <p>Chưa có dòng kiểm kê phù hợp.</p>}
        <ul className="divide-y divide-[var(--color-border)]">
          {rows.slice(0, 50).map((row) => <li key={row.code + ':' + row.sku} className="grid gap-1 py-3">
            <strong>{row.sku} · {row.product} · {row.kind}</strong>
            <p>Tồn sổ {row.before} · Đang giữ {row.reserved} · Đếm {row.counted} · Lệch {showDiff(row.difference)}</p>
            <p className="break-all">Phiếu {row.code}</p>
            <p>{new Date(row.countedAt).toLocaleString('vi-VN')}{row.actor ? ' · ' + row.actor : ''}</p>
            {row.note && <p className="break-words">{row.note}</p>}
          </li>)}
        </ul>
        {(page > 0 || rows.length > 50) && <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={outlineButton} disabled={!page} onClick={() => setPage(page - 1)}>Trang trước</button>
          <span>Trang {page + 1}</span>
          <button type="button" className={outlineButton} disabled={rows.length <= 50} onClick={() => setPage(page + 1)}>Trang sau</button>
        </div>}
      </>
    )}</LoadGate>
  </>;
}
