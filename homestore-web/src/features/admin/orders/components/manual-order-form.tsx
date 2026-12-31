'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { CartPicture } from '@/features/cart/components/cart-picture';
import { errorBox, inputBox, mainButton, outlineButton } from '@/features/admin/goods/components/styles';
import { formatVND } from '@/lib/format-currency';
import { newRequestId } from '@/lib/utils/request-id';
import { isVietnamesePhone, normalizeVietnamesePhone } from '@/lib/utils/vietnamese-phone';
import {
  createManualOrder, searchManualItems, manualSourceLabel, type ManualItem, type ManualOrderDetails, type ManualSource,
} from '../data/manual-order-api';

type Chosen = ManualItem & { quantity: string };
const initial: ManualOrderDetails = {
  source: 'PHONE', customerName: '', customerPhone: '', shippingAddressLine1: '', shippingWard: '',
  shippingProvince: '', orderNotes: '', paymentMethod: 'COD',
};
const panel = 'grid min-w-0 gap-3 rounded-xl border border-[var(--color-border)] bg-white p-4 sm:p-5';
const heading = 'font-editorial text-2xl font-extrabold text-[var(--color-brand)]';
const action = ' disabled:opacity-50';
const maxRows = 50;

const validQuantity = (row: Chosen) =>
  /^\d{1,7}$/.test(row.quantity) && Number(row.quantity) >= 1 &&
  Number(row.quantity) <= Math.min(row.available, 1_000_000);

export function ManualOrderForm() {
  const router = useRouter();
  const [details, setDetails] = useState(initial);
  const [selected, setSelected] = useState<Chosen[]>([]);
  const [shipping, setShipping] = useState('');
  const [error, setError] = useState('');
  const [phoneError, setPhoneError] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const request = useRef('');
  const phoneInput = useRef<HTMLInputElement>(null);
  const message = useRef<HTMLParagraphElement>(null);
  const subtotal = selected.reduce((total, row) => total + row.price * (Number(row.quantity) || 0), 0);
  const fee = Number(shipping);
  const hasFee = /^\d{1,9}$/.test(shipping) && fee <= 100_000_000;
  const set = <K extends keyof ManualOrderDetails,>(key: K, value: ManualOrderDetails[K]) =>
    setDetails((current) => ({ ...current, [key]: value }));

  function choose(item: ManualItem) {
    setError('');
    setSelected((current) => {
      const existing = current.find(({ variantId }) => variantId === item.variantId);
      if (existing) return current.map((row) => row.variantId === item.variantId ? { ...item, quantity: row.quantity } : row);
      return current.length < maxRows ? [...current, { ...item, quantity: '1' }] : current;
    });
  }

  function showError(text: string) {
    setError(text);
    requestAnimationFrame(() => message.current?.focus());
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy.current) return;
    setError('');
    const customerPhone = normalizeVietnamesePhone(details.customerPhone);
    if (!isVietnamesePhone(customerPhone)) {
      setPhoneError(true);
      phoneInput.current?.focus();
      return;
    }
    if (!selected.length || !selected.every(validQuantity)) {
      showError('Chọn ít nhất một SKU và kiểm tra số lượng không vượt số còn bán.');
      return;
    }
    if (!hasFee) {
      showError('Nhập phí giao bằng số đồng nguyên từ 0 đến 100 triệu.');
      return;
    }
    request.current ||= newRequestId();
    busy.current = true;
    setSaving(true);
    try {
      const order = await createManualOrder(request.current, { ...details, customerPhone }, fee,
        selected.map((row) => ({ variantId: row.variantId, quantity: Number(row.quantity), expectedPrice: row.price })));
      router.push('/admin/orders/' + order.id);
    } catch (cause) {
      busy.current = false;
      setSaving(false);
      showError(cause instanceof Error ? cause.message : 'Chưa tạo được đơn. Kiểm tra rồi gửi lại.');
    }
  }

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1.1fr_1fr]">
      <section className={panel} aria-label="Món trong đơn">
        <h2 className={heading}>Món trong đơn</h2>
        <SkuPicker disabled={saving} selected={selected} onChoose={choose} />
        {selected.length === 0 ? <p className="text-[var(--color-muted)]">Chưa chọn món.</p> : (
          <ul aria-label="SKU đã chọn" className="divide-y divide-[var(--color-border)]">
            {selected.map((row) => (
              <li key={row.variantId} className="grid gap-2 py-3">
                <div className="flex min-w-0 items-start gap-2">
                  <div className="size-12 shrink-0 overflow-hidden rounded-lg"><CartPicture url={row.thumbnailUrl} name={row.product} /></div>
                  <div className="min-w-0 break-words">
                    <strong>{row.product} · {row.variant}</strong>
                    <p className="text-sm">{row.sku} · {formatVND(row.price)} / món · Còn {row.available}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <label className="w-36">Số lượng
                    <input aria-label={'Số lượng ' + row.sku} className={inputBox} inputMode="numeric" maxLength={7}
                      disabled={saving} aria-invalid={!validQuantity(row)} value={row.quantity}
                      onChange={(event) => setSelected((current) => current.map((item) =>
                        item.variantId === row.variantId ? { ...item, quantity: event.target.value } : item))} />
                  </label>
                  <strong className="pb-3">{validQuantity(row) ? formatVND(row.price * Number(row.quantity)) : '—'}</strong>
                  <button type="button" disabled={saving} aria-label={'Bỏ ' + row.sku}
                    className={outlineButton + action} onClick={() => setSelected((current) =>
                      current.filter((item) => item.variantId !== row.variantId))}>Bỏ</button>
                </div>
                {!validQuantity(row) && <p className="text-sm font-semibold text-[var(--color-price)]">Số lượng phải từ 1 đến số còn bán, tối đa 1 triệu.</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <form className={panel} onSubmit={submit} aria-label="Thông tin tạo đơn">
        <h2 className={heading}>Giao hàng và thanh toán</h2>
        <fieldset disabled={saving} className="grid min-w-0 gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Nguồn đơn
              <select className={inputBox} value={details.source} onChange={(e) => set('source', e.target.value as ManualSource)}>
                <option value="PHONE">{manualSourceLabel.PHONE}</option>
                <option value="ZALO">{manualSourceLabel.ZALO}</option>
              </select>
            </label>
            <label>Thanh toán
              <select className={inputBox} value={details.paymentMethod}
                onChange={(e) => set('paymentMethod', e.target.value as ManualOrderDetails['paymentMethod'])}>
                <option value="COD">COD · Thu khi giao</option>
                <option value="BANK_TRANSFER">Chuyển khoản</option>
              </select>
            </label>
            <label>Tên người nhận
              <input className={inputBox} required maxLength={120} value={details.customerName}
                onChange={(e) => set('customerName', e.target.value)} />
            </label>
            <label>Số điện thoại
              <input ref={phoneInput} className={inputBox} type="tel" required maxLength={20} value={details.customerPhone}
                aria-invalid={phoneError} aria-describedby={phoneError ? 'manual-phone-error' : undefined}
                onChange={(e) => { set('customerPhone', e.target.value); setPhoneError(false); }} />
              {phoneError && <span id="manual-phone-error" className="block text-sm text-[var(--color-price)]">Kiểm tra số điện thoại người nhận.</span>}
            </label>
            <label>Tỉnh hoặc thành phố
              <input className={inputBox} required maxLength={100} value={details.shippingProvince}
                onChange={(e) => set('shippingProvince', e.target.value)} />
            </label>
            <label>Phường hoặc xã
              <input className={inputBox} required maxLength={100} value={details.shippingWard}
                onChange={(e) => set('shippingWard', e.target.value)} />
            </label>
          </div>
          <label>Số nhà, đường hoặc thôn
            <input className={inputBox} required maxLength={255} value={details.shippingAddressLine1}
              onChange={(e) => set('shippingAddressLine1', e.target.value)} />
          </label>
          <label>Ghi chú giao hàng
            <textarea className={inputBox} maxLength={500} rows={2} value={details.orderNotes}
              onChange={(e) => set('orderNotes', e.target.value)} />
          </label>
          <label>Phí ship (đ)
            <input className={inputBox} inputMode="numeric" required maxLength={9} placeholder="Nhập 0 nếu miễn phí"
              value={shipping} onChange={(e) => setShipping(e.target.value)} />
          </label>
        </fieldset>
        <dl className="grid gap-2 rounded-lg bg-[var(--color-brand-soft)] p-3">
          <div className="flex justify-between gap-3"><dt>Tiền hàng</dt><dd>{formatVND(subtotal)}</dd></div>
          <div className="flex justify-between gap-3"><dt>Phí ship</dt><dd>{hasFee ? formatVND(fee) : '—'}</dd></div>
          <div className="flex justify-between gap-3 font-bold"><dt>Tổng đơn</dt><dd>{hasFee ? formatVND(subtotal + fee) : '—'}</dd></div>
        </dl>
        {error && <p ref={message} role="alert" tabIndex={-1} className={errorBox}>{error}</p>}
        <button type="submit" className={mainButton + action} disabled={saving}>
          {saving ? 'Đang tạo đơn…' : 'Tạo đơn và trừ tồn'}
        </button>
      </form>
    </div>
  );
}

function SkuPicker({ disabled, selected, onChoose }: {
  disabled: boolean; selected: Chosen[]; onChoose: (item: ManualItem) => void;
}) {
  const [q, setQuery] = useState('');
  const [results, setResults] = useState<ManualItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function search(event: FormEvent) {
    event.preventDefault();
    if (!q.trim() || loading) return;
    setLoading(true);
    setError('');
    setResults(null);
    try {
      setResults(await searchManualItems(q.trim()));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa tìm được SKU.');
    } finally {
      setLoading(false);
    }
  }

  return <>
    <form className="flex flex-wrap items-end gap-2" onSubmit={search}>
      <label className="min-w-0 flex-1">Tìm SKU hoặc tên món
        <input type="search" className={inputBox} value={q} required maxLength={120} disabled={disabled || loading}
          onChange={(e) => { setQuery(e.target.value); setResults(null); setError(''); }} />
      </label>
      <button type="submit" className={outlineButton + action} disabled={disabled || loading}>
        {loading ? 'Đang tìm…' : 'Tìm món'}
      </button>
    </form>
    {error && <p role="alert" className={errorBox}>{error}</p>}
    {results && results.length === 0 && <p role="status">Không tìm thấy SKU đang bán.</p>}
    {results && results.length > 0 && (
      <ul aria-label="Kết quả tìm SKU" className="max-h-72 divide-y divide-[var(--color-border)] overflow-y-auto rounded-lg border border-[var(--color-border)] p-2">
        {results.map((item) => {
          const exists = selected.some(({ variantId }) => variantId === item.variantId);
          return <li key={item.variantId} className="flex flex-wrap items-center justify-between gap-2 p-2">
            <div className="min-w-0 break-words">
              <p className="font-bold">{item.product} · {item.variant}</p>
              <p className="text-sm">{item.sku} · {formatVND(item.price)} · Còn {item.available}</p>
            </div>
            <button type="button" className={outlineButton + action} aria-label={(exists ? 'Cập nhật ' : 'Chọn ') + item.sku}
              disabled={disabled || (!exists && (item.available <= 0 || selected.length >= maxRows))}
              onClick={() => onChoose(item)}>{exists ? 'Cập nhật dòng' : 'Chọn'}</button>
          </li>;
        })}
      </ul>
    )}
  </>;
}
