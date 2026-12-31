'use client';

import { useCallback, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { formatVND } from '@/lib/format-currency';
import { findReceiptSku, type StockReceiptItem } from '../data/goods-api';
import { fetchSuppliers, receiveBatch, type ReceiptBatch, type Supplier } from '../data/purchase-stock-api';
import {
  IMPORT_LIMIT, RECEIPT_HEADER, SKU_FORMAT, importInteger, normalizeCell, readTable, templateHref,
} from '../model/goods-import';
import { LoadGate } from './load-gate';
import { errorBox, inputBox, mainButton, outlineButton } from './styles';

type Line = {
  number: number;
  sku: string;
  quantity: number;
  cost: string;
  item?: StockReceiptItem;
  error?: string;
};

const validCost = (value: number) => Number.isInteger(value) && value >= 0 && value <= 1_000_000_000;
const totalFormat = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export function StockReceiptForm({ initialPlan }: { initialPlan: string }) {
  const [code, setCode] = useState('');
  const [source, setSource] = useState(initialPlan);
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [batch, setBatch] = useState<ReceiptBatch | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const checked = lines.length > 0 && lines.every((line) => line.item);
  const priced = lines.length > 0 && lines.every((line) => validCost(importInteger(line.cost)));
  const total = checked && priced ? lines.reduce((sum, line) =>
    sum + BigInt(line.quantity) * BigInt(importInteger(line.cost)), BigInt(0)) : null;

  function resetPreview() {
    setLines([]);
    setBatch(null);
    setMessage('');
    setError('');
  }

  async function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (running.current) return;
    if (!SKU_FORMAT.test(code.trim())) {
      setError('Nhập mã phiếu bằng chữ, số hoặc dấu . _ / -.');
      return;
    }
    const table = readTable(source);
    if (normalizeCell(table[0]?.cells[0] ?? '') === 'sku') table.shift();
    if (!table.length || table.length > IMPORT_LIMIT) {
      setError('Mỗi phiếu cần từ 1 đến ' + IMPORT_LIMIT + ' dòng.');
      return;
    }
    const skus = new Map<string, number>();
    for (const { cells } of table) {
      const key = normalizeCell(cells[0] ?? '');
      skus.set(key, (skus.get(key) ?? 0) + 1);
    }

    running.current = true;
    setBusy(true);
    resetPreview();
    setMessage('Đang kiểm tra SKU…');
    try {
      const result: Line[] = [];
      for (const { number, cells } of table) {
        const [sku, amount = '', cost = ''] = cells;
        const quantity = importInteger(amount);
        const row = { number, sku, quantity, cost };
        if (cells.length < 2 || cells.length > 3 || !sku || sku.length > 80 ||
          !Number.isInteger(quantity) || quantity < 1 || quantity > 1_000_000) {
          result.push({ ...row, error: 'Kiểm tra SKU, số lượng nhập dương và cột giá nhập.' });
        } else if ((skus.get(normalizeCell(sku)) ?? 0) > 1) {
          result.push({ ...row, error: 'SKU lặp trong phiếu. Gộp số lượng vào một dòng.' });
        } else {
          try {
            result.push({ ...row, item: await findReceiptSku(sku) });
          } catch (cause) {
            result.push({ ...row, error: cause instanceof Error ? cause.message : 'Chưa kiểm tra được SKU.' });
          }
        }
      }
      setLines(result);
      setMessage('Đã kiểm tra ' + result.filter(({ item }) => item).length + '/' + result.length + ' SKU.');
    } finally {
      setBusy(false);
      running.current = false;
    }
  }

  async function submit() {
    if (running.current || !supplier || !checked || !priced) return;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      const saved = await receiveBatch(code.trim(), supplier.id, lines.map((line) => ({
        sku: line.item?.sku ?? line.sku, quantity: line.quantity, unitCost: importInteger(line.cost),
      })));
      setBatch(saved);
      setMessage(saved.alreadyReceived ? 'Phiếu này đã được ghi nhận từ trước.'
        : 'Đã lưu phiếu ' + saved.code + ' và cộng tồn ' + saved.items.length + ' SKU.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được phiếu nhập.');
    } finally {
      setBusy(false);
      running.current = false;
    }
  }

  return (
    <div className="mt-5 grid gap-4">
      <SupplierPicker selected={supplier} disabled={busy} onChange={(value) => {
        setSupplier(value);
        setBatch(null);
        setMessage('');
        setError('');
      }} />
      <form onSubmit={preview} className="grid max-w-3xl gap-3">
        <p>Dán SKU, số lượng và giá nhập một đơn vị từ Excel. Nếu bảng chỉ có SKU và số lượng, bổ sung giá sau khi kiểm tra.</p>
        <a href={templateHref(RECEIPT_HEADER)} download="mau-phieu-nhap.tsv" className="w-fit font-semibold underline">
          Tải bảng mẫu nhập thêm
        </a>
        <label className="grid gap-1 font-semibold">
          Mã phiếu nhập
          <input value={code} maxLength={80} disabled={busy} placeholder="Ví dụ NHAP-001"
            onChange={(event) => { setCode(event.target.value); resetPreview(); }} className={inputBox} />
        </label>
        <label className="grid gap-1 font-semibold">
          Bảng nhập thêm
          <textarea rows={5} value={source} maxLength={90_000} disabled={busy} placeholder={RECEIPT_HEADER}
            onChange={(event) => { setSource(event.target.value); resetPreview(); }} className={inputBox} />
        </label>
        <button className={outlineButton} disabled={busy}>Kiểm tra tồn theo SKU</button>
      </form>
      {message && <p role="status" className="font-semibold">{message}</p>}
      {error && <p role="alert" className={errorBox}>{error}</p>}
      {lines.length > 0 && (
        <>
          <div aria-label="Chi tiết phiếu nhập" className="grid gap-2">
            {lines.map(({ number, sku, quantity, cost, item, error: rowError }) => {
              const result = batch?.items.find((entry) => entry.sku === item?.sku);
              const unitCost = importInteger(cost);
              return <article key={number} className="grid gap-2 rounded-xl border border-[var(--color-border)] p-3 sm:grid-cols-[1fr_12rem_9rem]">
                <div>
                  <strong>{item?.sku ?? sku}</strong>
                  {item && <p><Link className="underline" href={'/admin/products/' + item.productId}>{item.product} · {item.kind}</Link></p>}
                  {item && <p>Tồn {item.quantity} · Nhập +{quantity}{result ? ' · Tồn lúc ghi ' + result.quantityAfter : ''}</p>}
                  {rowError && <p className={errorBox}>{rowError}</p>}
                </div>
                {item && <label>Giá nhập một đơn vị
                  <input aria-label={'Giá nhập ' + item.sku} className={inputBox} value={cost} inputMode="numeric"
                    aria-invalid={cost !== '' && !validCost(unitCost)} disabled={busy || !!batch}
                    onChange={(event) => setLines((current) => current.map((line) =>
                      line.number === number ? { ...line, cost: event.target.value } : line))} />
                </label>}
                {item && <p>Thành tiền<br /><strong>{validCost(unitCost) ? formatVND(unitCost * quantity) : '—'}</strong></p>}
              </article>;
            })}
          </div>
          {total !== null && <p>Tổng giá nhập <strong>{totalFormat.format(total)}</strong></p>}
          {checked && !priced && <p>Nhập giá bằng số đồng nguyên, từ 0 đến 1 tỷ cho từng SKU.</p>}
          {!batch && <button type="button" className={mainButton + ' w-fit'} disabled={busy || !supplier || !checked || !priced}
            onClick={submit}>{busy ? 'Đang xử lý…' : 'Lưu phiếu và cộng tồn'}</button>}
          {batch && <Link href={{ pathname: '/admin/products/warehouse', query: { tab: 'receipts', q: batch.code } }}
            className={outlineButton + ' w-fit'}>Mở phiếu đã lưu</Link>}
        </>
      )}
    </div>
  );
}

function SupplierPicker({ selected, disabled, onChange }: {
  selected: Supplier | null; disabled: boolean; onChange: (supplier: Supplier | null) => void;
}) {
  const [typed, setTyped] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const load = useCallback(() => fetchSuppliers(query, page, true), [query, page]);

  return <section aria-label="Chọn nhà cung cấp" className="grid max-w-3xl gap-2">
    <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); setQuery(typed.trim()); setPage(0); }}>
      <label>Tìm nhà cung cấp
        <input className={inputBox} type="search" value={typed} maxLength={160} disabled={disabled}
          onChange={(e) => setTyped(e.target.value)} />
      </label>
      <button className={outlineButton} disabled={disabled}>Tìm</button>
      <Link href="/admin/products/warehouse?tab=suppliers" className="flex min-h-12 items-center font-medium underline">
        Quản lý nhà cung cấp
      </Link>
    </form>
    <LoadGate key={JSON.stringify([query, page])} load={load}>{(rows) => (
      <>
        <label className="grid gap-1 font-semibold">Nhà cung cấp của lô
          <select className={inputBox} disabled={disabled} value={selected?.id ?? ''}
            onChange={(e) => onChange(rows.find(({ id }) => id === Number(e.target.value)) ?? null)}>
            <option value="">Chọn nhà cung cấp</option>
            {selected && !rows.slice(0, 50).some(({ id }) => id === selected.id) && <option value={selected.id}>{selected.name}</option>}
            {rows.slice(0, 50).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {(page > 0 || rows.length > 50) && <div className="flex flex-wrap gap-2">
          <button type="button" className={outlineButton} disabled={!page || disabled} onClick={() => setPage(page - 1)}>Trang trước</button>
          <button type="button" className={outlineButton} disabled={rows.length <= 50 || disabled} onClick={() => setPage(page + 1)}>Trang sau</button>
        </div>}
        {rows.length === 0 && <p>Không có nhà cung cấp đang dùng trong kết quả.</p>}
      </>
    )}</LoadGate>
  </section>;
}
