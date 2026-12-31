'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { inputBox, outlineButton, pageTitle } from '@/features/admin/goods/components/styles';
import { adminRequest } from '@/features/admin/request';

type Row = { term: string; searches: number; misses: number; opens: number; adds: number };

export function SearchReport() {
  const [days, setDays] = useState(30);
  const [misses, setMisses] = useState(false);
  const load = useCallback(() => adminRequest<Row[]>('/sales/search?days=' + days + '&missesOnly=' + misses), [days, misses]);
  return <section className="grid gap-4">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className={pageTitle}>Từ khóa khách tìm</h1>
      <Link href="/admin/sales" className={outlineButton}>Số liệu bán hàng</Link>
    </header>
    <p>Số lượt từ khi bật thống kê. Chỉ hiện cụm được tìm từ hai lượt trong kỳ. Lượt thêm giỏ được gắn với món đã mở từ kết quả.</p>
    <div className="flex flex-wrap items-end gap-4">
      <label>Kỳ báo cáo<select className={inputBox} value={days} onChange={(event) => setDays(Number(event.target.value))}>
        <option value={1}>Hôm nay</option><option value={7}>7 ngày</option><option value={30}>30 ngày</option>
      </select></label>
      <label className="my-3 flex items-center gap-2"><input type="checkbox" checked={misses}
        onChange={(event) => setMisses(event.target.checked)} />Có lượt không ra hàng</label>
    </div>
    <LoadGate load={load} key={days + ':' + misses}>
      {(rows) => rows.length ? <div className="overflow-x-auto">
        <table className="w-full min-w-[35rem] text-sm">
          <thead className="bg-[var(--color-brand-soft)]"><tr>
            {['Cụm từ', 'Lượt tìm', 'Không ra hàng', 'Mở món', 'Thêm giỏ'].map((label) =>
              <th key={label} scope="col" className="p-3 text-left">{label}</th>)}
          </tr></thead>
          <tbody>{rows.map((row) => <tr key={row.term} className="border-b border-[var(--color-border)]">
            <td className="p-3"><Link href={'/products?q=' + encodeURIComponent(row.term)} target="_blank" className="underline">{row.term}</Link></td>
            <td className="p-3">{row.searches}</td><td className="p-3">{row.misses}</td>
            <td className="p-3">{row.opens}</td><td className="p-3">{row.adds}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p>Chưa có đủ lượt tìm trong kỳ này.</p>}
    </LoadGate>
  </section>;
}
