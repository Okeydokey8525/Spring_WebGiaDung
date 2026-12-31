'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { adminRequest } from '@/features/admin/request';
import { inspectOffer, type MerchantOffer } from '@/features/catalog/model/merchant-offer';
import { LoadGate } from './load-gate';
import { outlineButton, pageTitle } from './styles';

const PAGE = 50;

export function GoogleReadiness({ siteUrl }: { siteUrl: string | null }) {
  const [cursors, setCursors] = useState([0]);
  const [locations, setLocations] = useState<Set<string> | null>(null);
  const [sitemapError, setSitemapError] = useState(false);
  const after = cursors[cursors.length - 1];
  const load = useCallback(() => adminRequest<{ orderingOpen: boolean; offers: MerchantOffer[] }>(
    '/goods/google?after=' + after), [after]);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/sitemap.xml', { signal: controller.signal, cache: 'no-store' }).then(async (response) => {
      if (!response.ok) throw new Error('Sitemap unavailable');
      const doc = new DOMParser().parseFromString(await response.text(), 'application/xml');
      if (doc.querySelector('parsererror') || doc.documentElement.localName !== 'urlset') throw new Error('Invalid sitemap');
      setLocations(new Set(Array.from(doc.getElementsByTagName('loc'), (entry) => new URL(entry.textContent ?? '').pathname)));
    }).catch(() => { if (!controller.signal.aborted) setSitemapError(true); });
    return () => controller.abort();
  }, []);
  const ready = siteUrl?.startsWith('https://') ?? false;
  return <section className="grid gap-4">
    <h1 className={pageTitle}>Kiểm tra dữ liệu Google</h1>
    <div className="flex flex-wrap gap-3">
      <Link href="/sitemap.xml" target="_blank" className={outlineButton}>Mở sitemap</Link>
      {ready && <Link href="/merchant-feed.xml" target="_blank" className={outlineButton}>Mở nguồn Shopping</Link>}
    </div>
    <p>{ready ? 'Tên miền HTTPS đã cấu hình.' : 'Nguồn Shopping cần tên miền HTTPS của cửa hàng.'}
      {' '}Cột sitemap kiểm tra tệp hiện tại. Trạng thái trên Google được xem trong Search Console và Merchant Center.</p>
    <LoadGate key={after} load={load}>{({ offers, orderingOpen }) => <>
      {!orderingOpen && <p>Shop đang ngưng nhận đơn. Nguồn Shopping tạm dừng.</p>}
      {!offers.length && <p>Chưa có loại đang bán để kiểm tra.</p>}
      {offers.length > 0 && <div className="overflow-x-auto">
        <table className="w-full min-w-[37rem] text-sm">
          <thead className="bg-[var(--color-brand-soft)]"><tr>
            {['SKU và sản phẩm', 'Sitemap', 'Dữ liệu Shopping'].map((label) =>
              <th key={label} scope="col" className="p-3 text-left">{label}</th>)}
          </tr></thead>
          <tbody>{offers.slice(0, PAGE).map((offer) => {
            const path = '/products/' + encodeURIComponent(offer.slug);
            const { issues } = inspectOffer(offer, siteUrl ?? window.location.origin);
            return <tr key={offer.variantId} className="border-b border-[var(--color-border)] align-top">
              <td className="p-3"><Link href={path} target="_blank" className="font-semibold underline">{offer.title}</Link>
                <p>{offer.sku}</p>
                <Link className="underline" href={'/admin/products?q=' + encodeURIComponent(offer.sku)}>Tìm SKU để sửa</Link></td>
              <td className="p-3">{sitemapError ? 'Chưa đọc được' : !locations ? 'Đang kiểm tra'
                : locations.has(path) ? 'Có URL' : 'Thiếu URL'}</td>
              <td className="p-3">{issues.length ? issues.join(' · ') : 'Đủ trường dữ liệu cơ bản'}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={outlineButton} disabled={cursors.length === 1}
          onClick={() => setCursors(cursors.slice(0, -1))}>Trang trước</button>
        <span>Trang {cursors.length}</span>
        <button type="button" className={outlineButton} disabled={offers.length <= PAGE}
          onClick={() => setCursors([...cursors, offers[PAGE - 1].variantId])}>Trang sau</button>
      </div>
    </>}</LoadGate>
  </section>;
}
