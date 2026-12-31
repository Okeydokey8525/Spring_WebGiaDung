'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import { createPortal } from 'react-dom';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { mainButton, outlineButton, pageTitle } from '@/features/admin/goods/components/styles';
import { SHOP_NAME } from '@/lib/config/shop';
import { formatVND } from '@/lib/format-currency';
import { fetchPacking, type PackingSlip } from '../data/order-board-api';
import { hasOwnTitle } from '../model/order-words';
import { carrierLabel } from '../model/shipment';
import styles from './packing-preview.module.css';

export function PackingPreview({ ids, batch }: { ids: string; batch: string }) {
  const load = useCallback(() => fetchPacking(ids, batch), [ids, batch]);
  return <section className="grid max-w-4xl gap-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className={pageTitle}>Phiếu đóng gói</h1>
      <Link href={batch ? '/admin/orders?tab=shipping' : '/admin/orders?tab=send'} className={outlineButton}>Về danh sách đơn</Link>
    </header>
    {ids || batch ? <LoadGate load={load}>{({ orders, cancelledCount }) => <>
      {cancelledCount > 0 && <p>Đã bỏ qua {cancelledCount} đơn bị hủy trong đợt này.</p>}
      {orders.length > 0 ? <>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={mainButton} onClick={() => window.print()}>In {orders.length} phiếu</button>
          <span>Khổ A4 · Mỗi đơn bắt đầu trên một trang</span>
        </div>
        <div className="grid gap-4">{orders.map((slip) => <Slip key={slip.id} slip={slip} />)}</div>
        {createPortal(
          <div className={styles.printSheets}>{orders.map((slip) => <Slip key={slip.id} slip={slip} />)}</div>,
          document.body
        )}
      </> : <p>Đợt này không còn đơn để in.</p>}
    </>}</LoadGate> : <p>Chọn đơn ở danh sách Chờ gửi để xem trước phiếu.</p>}
  </section>;
}

function Slip({ slip }: { slip: PackingSlip }) {
  let payment = 'Đã ghi nhận thanh toán';
  if (slip.codAmount !== null) payment = 'Thu hộ ' + formatVND(slip.codAmount);
  else if (slip.paymentStatus === 'REFUNDED') payment = 'Đã hoàn tiền';
  else if (slip.orderStatus === 'DELIVERED' && slip.paymentMethod === 'COD' && slip.paymentStatus !== 'PAID') {
    payment = 'Đã giao · Chờ tiền COD';
  }
  else if (slip.paymentStatus !== 'PAID') {
    payment = slip.paymentMethod === 'BANK_TRANSFER' ? 'Chuyển khoản · Không thu hộ' : 'Chưa chốt khoản thu hộ';
  }
  return <article className={styles.slip}>
    <header className={styles.titleRow}>
      <div><p className={styles.shopName}>{SHOP_NAME}</p><h2>Phiếu đóng gói</h2></div>
      <div><p>Mã đơn</p><strong>{slip.orderNumber}</strong></div>
    </header>
    <div className={styles.address}>
      <h3>Người nhận</h3>
      <p><strong>{slip.customerName}</strong> · {slip.customerPhone}</p>
      <p>{slip.address}</p>
    </div>
    <dl className={styles.delivery}>
      <div><dt>Hãng giao</dt><dd>{carrierLabel(slip.shipment)}</dd></div>
      <div><dt>Mã vận đơn</dt><dd>{slip.shipment.trackingCode ?? 'Chưa nhập'}</dd></div>
      <div><dt>Thanh toán</dt><dd>{payment}</dd></div>
    </dl>
    <table>
      <thead><tr><th scope="col">Món và loại</th><th scope="col">SKU</th><th scope="col">SL</th><th scope="col">Đã gói</th></tr></thead>
      <tbody>{slip.items.map((item, index) => <tr key={item.sku + ':' + index}>
        <td>{item.productName}
          {hasOwnTitle(item.variantTitle, item.productName) && <span className={styles.variant}>{item.variantTitle}</span>}</td>
        <td>{item.sku}</td><td>{item.quantity}</td>
        <td><span className={styles.box} aria-hidden="true" /></td>
      </tr>)}</tbody>
    </table>
    {slip.orderNotes && <p className={styles.note}><strong>Khách dặn</strong> {slip.orderNotes}</p>}
    <p className={styles.note}><strong>Tổng cộng {slip.items.reduce((sum, item) => sum + item.quantity, 0)} món</strong></p>
  </article>;
}
