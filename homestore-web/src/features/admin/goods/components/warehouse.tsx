'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import { adminRequest } from '@/features/admin/request';
import { formatVND } from '@/lib/format-currency';
import { importInteger, readTable, SKU_FORMAT } from '../model/goods-import';
import { LoadGate } from './load-gate';
import { inputBox, mainButton, outlineButton, pageTitle } from './styles';
import { WarehouseCounts } from './warehouse-counts';
import { WarehouseSuppliers } from './warehouse-suppliers';

type Stock = {
  productId: number; sku: string; product: string; kind: string; price: number;
  onSale: boolean; onHand: number; available: number; threshold: number; sold: number; suggested: number;
};
type Receipt = {
  code: string; sku: string; productId: number; product: string; before: number;
  added: number; after: number; actor: string | null; receivedAt: string;
  supplierName: string | null; unitCost: number | null; lineCost: number | null;
};
type Price = { sku: string; expected: number; price: number };
const PAGE = 50;
const priceHeader = 'SKU\tGiá hiện tại\tGiá mới';

function exportTable(name: string, header: string, rows: (string | number)[][]) {
  const cell = (value: string | number) => typeof value === 'number' ? String(value)
    : value.replaceAll(/[\t\n\r]/g, ' ').replace(/^[=+@-]/, "'$&");
  const content = '\uFEFF' + [header, ...rows.map((row) => row.map(cell).join('\t'))].join('\r\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/tab-separated-values;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const warehouseTabs = {
  stock: 'Tồn và đề xuất nhập',
  receipts: 'Phiếu nhập',
  suppliers: 'Nhà cung cấp',
  counts: 'Kiểm kê',
  prices: 'Cập nhật giá',
} as const;

export function Warehouse({ initialLow, initialTab, initialQuery, initialSkus }: {
  initialLow: boolean; initialTab: keyof typeof warehouseTabs; initialQuery: string; initialSkus: string[];
}) {
  const [tab, setTab] = useState(initialTab);
  const [version, setVersion] = useState(0);
  return (
    <section className="grid gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={pageTitle}>Kho theo SKU</h1>
        <Link href="/admin/products/import?tab=receipt" className={mainButton}>Nhập thêm theo SKU</Link>
      </header>
      <nav aria-label="Công việc trong kho" className="flex flex-wrap gap-2">
        {(Object.keys(warehouseTabs) as (keyof typeof warehouseTabs)[])
          .map((key) => <button key={key} type="button" aria-pressed={tab === key}
            onClick={() => setTab(key)} className={tab === key ? mainButton : outlineButton}>{warehouseTabs[key]}</button>)}
      </nav>
      {tab === 'stock' && <StockList key={version} initialLow={initialLow} />}
      {tab === 'receipts' && <ReceiptList initialQuery={initialQuery} />}
      {tab === 'suppliers' && <WarehouseSuppliers />}
      {tab === 'counts' && <WarehouseCounts initialSkus={initialSkus} />}
      {tab === 'prices' && <PriceForm onSaved={() => setVersion((value) => value + 1)} />}
    </section>
  );
}

function TableNav({ page, more, onPage }: { page: number; more: boolean; onPage: (page: number) => void }) {
  return <div className="flex flex-wrap items-center gap-3">
    <button type="button" className={outlineButton} disabled={!page} onClick={() => onPage(page - 1)}>Trang trước</button>
    <span>Trang {page + 1}</span>
    <button type="button" className={outlineButton} disabled={!more} onClick={() => onPage(page + 1)}>Trang sau</button>
  </div>;
}

function StockList({ initialLow }: { initialLow: boolean }) {
  const [typed, setTyped] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [low, setLow] = useState(initialLow);
  const [lead, setLead] = useState(7);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [selected, setSelected] = useState<Record<string, number>>({});
  const selection = Object.entries(selected);
  const search = new URLSearchParams({ q: query, low: String(low), leadDays: String(lead), page: String(page) }).toString();
  const load = useCallback(() => adminRequest<Stock[]>('/goods/warehouse?' + search), [search]);
  const cells = 'p-3 text-left align-top';
  const exportStock = async () => {
    setExporting(true);
    setExportError('');
    try {
      const all: Stock[] = [];
      const filters = new URLSearchParams(search);
      for (let index = 0; ; index++) {
        filters.set('page', String(index));
        const batch = await adminRequest<Stock[]>('/goods/warehouse?' + filters);
        all.push(...batch.slice(0, PAGE));
        if (batch.length <= PAGE) break;
      }
      exportTable('ton-kho-sku.tsv', 'SKU\tMón\tLoại\tGiá\tTồn\tCòn bán được\tBán 30 ngày\tGợi ý',
        all.map((row) => [row.sku, row.product, row.kind, row.price, row.onHand, row.available, row.sold, row.suggested]));
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Chưa xuất được bảng tồn.');
    } finally {
      setExporting(false);
    }
  };
  return <>
    <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
      event.preventDefault(); setPage(0); setQuery(typed.trim());
    }}>
      <label>Tìm tên món hoặc SKU<input value={typed} maxLength={150} className={inputBox}
        onChange={(event) => setTyped(event.target.value)} /></label>
      <button className={outlineButton}>Tìm</button>
      <label className="my-3 flex items-center gap-2"><input type="checkbox" checked={low}
        onChange={(event) => { setPage(0); setLow(event.target.checked); }} />Chỉ hàng sắp hết</label>
      <label>Ngày chờ hàng<select className={inputBox} value={lead}
        onChange={(event) => { setPage(0); setLead(Number(event.target.value)); setSelected({}); }}>
        {[3, 7, 14, 30, 60, 90].map((days) => <option key={days} value={days}>{days} ngày</option>)}
      </select></label>
    </form>
    <p>Gợi ý dùng số lượng bán 30 ngày, thời gian chờ hàng, ngưỡng tồn và số còn bán được. SKU chưa có đơn đã nhận sẽ hiện “Chưa có số bán”.</p>
    <LoadGate key={search} load={load}>
      {(data) => {
        const rows = data.slice(0, PAGE);
        return <>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={outlineButton} disabled={exporting || !rows.length} onClick={exportStock}>
              {exporting ? 'Đang xuất bảng…' : 'Tải bảng tồn theo bộ lọc'}
            </button>
            <button type="button" className={outlineButton} disabled={!rows.length} onClick={() => exportTable(
              'bang-gia-trang-' + (page + 1) + '.tsv', priceHeader, rows.map((row) => [row.sku, row.price, row.price])
            )}>Tải bảng giá trang này</button>
            {selection.length > 0 && <Link className={mainButton} href={{
              pathname: '/admin/products/import',
              query: { tab: 'receipt', plan: selection.map(([sku, amount]) => sku + ':' + amount).join(',') },
            }}>Chuyển {selection.length} SKU sang phiếu nhập</Link>}
            {selection.length > 0 && <Link className={outlineButton} href={{
              pathname: '/admin/products/warehouse',
              query: { tab: 'counts', skus: selection.map(([sku]) => sku).join(',') },
            }}>Kiểm kê {selection.length} SKU đã chọn</Link>}
          </div>
          {exportError && <p role="alert">{exportError}</p>}
          {rows.length ? <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] text-sm">
              <thead className="bg-[var(--color-brand-soft)]"><tr>
                {['Chọn', 'SKU và tên món', 'Giá bán', 'Tồn / còn bán', 'Bán 30 ngày', 'Gợi ý nhập'].map((title) =>
                  <th className={cells} scope="col" key={title}>{title}</th>)}
              </tr></thead>
              <tbody>{rows.map((row) => <tr key={row.sku} className="border-b border-[var(--color-border)]">
                <td className={cells}><input type="checkbox" aria-label={'Chọn ' + row.sku} checked={row.sku in selected}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setSelected((current) => {
                      const next = { ...current };
                      if (checked) next[row.sku] = Math.max(1, Math.min(1_000_000, row.suggested));
                      else delete next[row.sku];
                      return next;
                    });
                  }} disabled={selection.length >= PAGE && !(row.sku in selected)} /></td>
                <td className={cells}><Link href={'/admin/products/' + row.productId} className="font-semibold underline">{row.product}</Link>
                  <p>{row.sku} · {row.kind}{row.onSale ? '' : ' · Đang ẩn'}</p></td>
                <td className={cells}>{formatVND(row.price)}</td>
                <td className={cells}>{row.onHand} / {row.available}<p>Ngưỡng {row.threshold}</p></td>
                <td className={cells}>{row.sold}</td><td className={cells}>{row.suggested || (row.sold ? '—' : 'Chưa có số bán')}</td>
              </tr>)}</tbody>
            </table>
          </div> : <p>Không có SKU phù hợp.</p>}
          <TableNav page={page} more={data.length > PAGE} onPage={setPage} />
        </>;
      }}
    </LoadGate>
  </>;
}

function ReceiptList({ initialQuery }: { initialQuery: string }) {
  const [typed, setTyped] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [page, setPage] = useState(0);
  const params = new URLSearchParams({ q: query, page: String(page) }).toString();
  const load = useCallback(() => adminRequest<Receipt[]>('/goods/warehouse/receipts?' + params), [params]);
  return <>
    <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
      event.preventDefault(); setQuery(typed.trim()); setPage(0);
    }}>
      <label>Mã phiếu hoặc SKU<input maxLength={80} value={typed} className={inputBox}
        onChange={(event) => setTyped(event.target.value)} /></label>
      <button className={outlineButton}>Tra phiếu</button>
    </form>
    <LoadGate key={params} load={load}>
      {(rows) => <>
        {!rows.length && <p>Chưa có dòng nhập hàng nào khớp.</p>}
        <ul className="divide-y divide-[var(--color-border)]">
          {rows.slice(0, PAGE).map((row) => <li key={row.code + ':' + row.sku} className="grid gap-1 py-3">
            <strong>{row.code} · {row.sku}</strong>
            <Link href={'/admin/products/' + row.productId} className="underline">{row.product}</Link>
            <span>Tồn {row.before} + {row.added} → {row.after}</span>
            {row.supplierName && <span>Nhà cung cấp · {row.supplierName}</span>}
            {row.unitCost === null ? <span>Chưa ghi giá nhập</span> :
              <span>Giá nhập {formatVND(row.unitCost)} / món · Thành tiền {formatVND(row.lineCost)}</span>}
            <span>{new Date(row.receivedAt).toLocaleString('vi-VN')} · {row.actor || 'Phiếu cũ, chưa lưu người nhập'}</span>
          </li>)}
        </ul>
        <TableNav page={page} more={rows.length > PAGE} onPage={setPage} />
      </>}
    </LoadGate>
  </>;
}

function PriceForm({ onSaved }: { onSaved: () => void }) {
  const [source, setSource] = useState('');
  const [rows, setRows] = useState<Price[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const preview = () => {
    const lines = readTable(source);
    if (lines[0]?.cells[0].toUpperCase() === 'SKU') lines.shift();
    setRows([]);
    if (!lines.length || lines.length > PAGE) return setMessage('Mỗi bảng cần từ 1 đến 50 dòng.');
    const next = lines.map(({ cells: [sku, expected = '', price = ''] }) =>
      ({ sku, expected: importInteger(expected), price: importInteger(price) }));
    const bad = next.findIndex(({ sku, price, expected }, index) => lines[index].cells.length !== 3 || !SKU_FORMAT.test(sku)
      || !Number.isInteger(price) || price < 1 || price > 1_000_000_000 || !Number.isInteger(expected)
      || expected < 0 || expected > 1_000_000_000);
    if (bad >= 0) return setMessage('Dòng ' + lines[bad].number + ' cần đúng SKU, giá hiện tại và giá mới hợp lệ.');
    if (new Set(next.map(({ sku }) => sku.toUpperCase())).size !== next.length) return setMessage('SKU bị lặp trong bảng.');
    setRows(next.filter(({ expected, price }) => expected !== price));
    setMessage(next.every(({ expected, price }) => expected === price) ? 'Không có dòng nào đổi giá.' : 'Kiểm tra bảng trước khi áp dụng.');
  };
  const apply = async () => {
    setBusy(true);
    try {
      await adminRequest('/goods/warehouse/prices', { method: 'PUT', body: { rows } });
      setMessage('Đã cập nhật giá ' + rows.length + ' SKU.');
      setRows([]);
      onSaved();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Chưa lưu được giá.');
    } finally {
      setBusy(false);
    }
  };
  return <div className="grid gap-3">
    <label>Dán ba cột SKU, Giá hiện tại, Giá mới từ Excel
      <textarea rows={6} className={inputBox} value={source} disabled={busy} onChange={(event) => {
        setSource(event.target.value); setRows([]); setMessage('');
      }} /></label>
    <button type="button" className={outlineButton + ' justify-self-start'} disabled={busy} onClick={preview}>Xem trước giá</button>
    {rows.length > 0 && <>
      <ul className="divide-y divide-[var(--color-border)]">
        {rows.map(({ sku, expected, price }) => <li key={sku} className="py-2">{sku} · {formatVND(expected)} → {formatVND(price)}</li>)}
      </ul>
      <button type="button" disabled={busy} onClick={apply} className={mainButton + ' justify-self-start'}>Áp dụng {rows.length} giá</button>
    </>}
    <p role="status">{message}</p>
  </div>;
}
