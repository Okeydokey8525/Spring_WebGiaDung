'use client';

import { useCallback, useState, type FormEvent } from 'react';
import { fetchSuppliers, saveSupplier, type Supplier, type SupplierInput } from '../data/purchase-stock-api';
import { LoadGate } from './load-gate';
import { errorBox, inputBox, mainButton, outlineButton } from './styles';

const empty: SupplierInput = { name: '', phone: '', email: '', address: '', notes: '', active: true };

export function WarehouseSuppliers() {
  const [typed, setTyped] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState<Supplier | 'new' | null>(null);
  const [message, setMessage] = useState('');
  const load = useCallback(() => fetchSuppliers(query, page), [query, page]);

  return (
    <section aria-label="Quản lý nhà cung cấp" className="grid gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault(); setQuery(typed.trim()); setPage(0);
        }}>
          <label>Tìm tên hoặc số điện thoại
            <input className={inputBox} type="search" value={typed} maxLength={160} onChange={(e) => setTyped(e.target.value)} />
          </label>
          <button className={outlineButton}>Tìm nhà cung cấp</button>
        </form>
        <button type="button" className={mainButton} onClick={() => { setMessage(''); setEditing('new'); }}>
          Thêm nhà cung cấp
        </button>
      </div>
      {message && <p className="font-medium text-[var(--color-brand)]" role="status">{message}</p>}
      {editing && <SupplierForm key={editing === 'new' ? 'new' : editing.id} supplier={editing === 'new' ? null : editing}
        onCancel={() => setEditing(null)} onSaved={(supplier) => {
          setEditing(null);
          setMessage(`Đã lưu ${supplier.name}.`);
          setRevision((value) => value + 1);
        }} />}
      <LoadGate key={JSON.stringify([query, page, revision])} load={load}>{(rows) => (
        <>
          {!rows.length && <p>Chưa có nhà cung cấp phù hợp.</p>}
          <ul className="divide-y divide-[var(--color-border)]">
            {rows.slice(0, 50).map((row) => (
              <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="grid min-w-0 gap-1">
                  <strong className="break-words">{row.name}</strong>
                  <span className="text-sm">{row.active ? 'Đang dùng' : 'Ngừng dùng'}</span>
                  {(row.phone || row.email) && <span className="break-all">{[row.phone, row.email].filter(Boolean).join(' · ')}</span>}
                  {row.address && <span className="break-words">{row.address}</span>}
                  {row.notes && <p className="whitespace-pre-line break-words">{row.notes}</p>}
                </div>
                <button className={outlineButton} type="button" onClick={() => { setMessage(''); setEditing(row); }}>
                  Sửa nhà cung cấp
                </button>
              </li>
            ))}
          </ul>
          {(page > 0 || rows.length > 50) && <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={outlineButton} disabled={!page} onClick={() => setPage(page - 1)}>Trang trước</button>
            <span>Trang {page + 1}</span>
            <button type="button" className={outlineButton} disabled={rows.length <= 50} onClick={() => setPage(page + 1)}>Trang sau</button>
          </div>}
        </>
      )}</LoadGate>
    </section>
  );
}

function SupplierForm({ supplier, onCancel, onSaved }: {
  supplier: Supplier | null; onCancel: () => void; onSaved: (supplier: Supplier) => void;
}) {
  const [draft, setDraft] = useState<SupplierInput>(supplier ?? empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const { name, phone, email, address, notes, active } = draft;
      onSaved(await saveSupplier({ name: name.trim(), phone, email, address, notes, active }, supplier?.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được nhà cung cấp.');
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={save} aria-label={supplier ? 'Sửa hồ sơ nhà cung cấp' : 'Hồ sơ nhà cung cấp mới'}
    className="grid gap-3 rounded-xl border border-[var(--color-border)] p-4">
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Tên nhà cung cấp
        <input className={inputBox} autoFocus required maxLength={160} value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
      </label>
      <label>Điện thoại
        <input className={inputBox} type="tel" maxLength={40} value={draft.phone ?? ''}
          onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
      </label>
      <label>Email
        <input className={inputBox} type="email" maxLength={180} value={draft.email ?? ''}
          onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
      </label>
      <label>Địa chỉ
        <input className={inputBox} maxLength={250} value={draft.address ?? ''}
          onChange={(e) => setDraft({ ...draft, address: e.target.value })} />
      </label>
    </div>
    <label>Ghi chú
      <textarea className={inputBox} maxLength={500} rows={2} value={draft.notes ?? ''}
        onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
    </label>
    <label className="flex min-h-11 items-center gap-2">
      <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
      Cho chọn ở phiếu nhập mới
    </label>
    {error && <p role="alert" className={errorBox}>{error}</p>}
    <div className="flex flex-wrap gap-2">
      <button className={mainButton} disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu nhà cung cấp'}</button>
      <button className={outlineButton} type="button" disabled={busy} onClick={onCancel}>Đóng</button>
    </div>
  </form>;
}
