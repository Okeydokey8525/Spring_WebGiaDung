'use client';

import React, { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import {
  errorBox,
  focusRing,
  mainButton,
  outlineButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';
import { AdminError } from '@/features/admin/request';
import type { Order } from '@/features/order/model/order';
import {
  formatShippingAddress,
  formatShippingFee,
  isAwaitingCod,
} from '@/features/order/model/order-format';
import { formatVND } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';
import { copyText } from '@/lib/utils/copy-text';
import { cn } from '@/lib/utils/cn';
import {
  changeOrder,
  confirmOrder,
  fetchOrder,
  fetchPackageWeight,
  type OrderStage,
  type PackageWeight,
  saveShippingFee,
} from '../data/order-board-api';
import {
  formatOrderTime,
  formatPhone,
  hasOwnTitle,
  shippingNote,
  stageOf,
} from '../model/order-words';
import { ConfirmDialog } from './confirm-dialog';
import { ContactButtons } from './contact-buttons';
import { FeeForm } from './fee-form';
import { ShipmentEditor } from './shipment-editor';
import { OrderReturnsPanel } from './order-returns';
import { FailedDeliveryPanel } from './failed-delivery-panel';
import { fetchFailedDelivery, reportFailedDelivery, type FailedDelivery } from '../data/failed-delivery-api';
import { manualSourceLabel } from '../data/manual-order-api';

const steps: { stage: OrderStage; label: string }[] = [
  { stage: 'CALL', label: 'Gọi khách' },
  { stage: 'SEND', label: 'Gửi hàng' },
  { stage: 'SHIPPING', label: 'Đang giao' },
  { stage: 'DONE', label: 'Đã giao' },
];

const heading =
  'font-editorial text-[26px] font-extrabold leading-tight text-[var(--color-brand)]';
const quietButton = `min-h-12 rounded-[var(--radius-control)] px-2 font-medium text-[var(--color-price)] underline ${focusRing}`;

export function OrderWork({ id }: { id: number }) {
  const load = useCallback(async () => {
    const [order, weight] = await Promise.all([
      fetchOrder(id),
      fetchPackageWeight(id),
    ]);
    const failure = order.orderStatus === 'CANCELLED' ? await fetchFailedDelivery(id) : undefined;
    return { order, weight, failure };
  }, [id]);

  return (
    <>
      <Link
        href="/admin/orders"
        className={`inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-medium text-[var(--color-brand)] underline ${focusRing}`}
      >
        Danh sách đơn
      </Link>
      <LoadGate load={load}>{(data) => <Work {...data} />}</LoadGate>
    </>
  );
}

type Question = 'cancel' | 'delivered' | 'failed' | null;

function Work({
  order: loaded,
  weight,
  failure: loadedFailure,
}: {
  order: Order;
  weight: PackageWeight;
  failure: FailedDelivery | undefined;
}) {
  const [order, setOrder] = useState(loaded);
  const [failure, setFailure] = useState(loadedFailure);
  const [isBusy, setIsBusy] = useState(false);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [question, setQuestion] = useState<Question>(null);
  const isSending = useRef(false);
  const stage = failure && !failure.inspectedAt ? 'RETURNING' : stageOf(order);
  const total = formatVND(order.totalAmount);
  const isUnpaid = order.paymentStatus === 'PENDING';
  const isCod = order.paymentMethod === 'COD';
  const codWaiting = isAwaitingCod(order);
  const reconciliationHref = '/admin/orders/reconciliation?' + new URLSearchParams({ q: order.orderNumber });

  const run = async (work: () => Promise<Order>, message: string) => {
    if (isSending.current) return;
    isSending.current = true;
    setIsBusy(true);
    setError('');
    setDone('');
    try {
      setOrder(await work());
      setDone(message);
      window.scrollTo({ top: 0 });
    } catch (cause) {
      setError(
        cause instanceof AdminError ? cause.message : 'Chưa lưu được. Bấm lại.'
      );
    }
    isSending.current = false;
    setIsBusy(false);
  };

  const markPaid = () =>
    run(
      () => changeOrder(order.id, order.orderStatus, 'PAID'),
      `Đã ghi nhận ${total}.`
    );

  const paidButton = (className: string) => (
    <button
      type="button"
      aria-disabled={isBusy}
      onClick={markPaid}
      className={className}
    >
      Đã nhận đủ {total}
    </button>
  );
  const cancelButton = (label: string) => (
    <button
      type="button"
      onClick={() => setQuestion('cancel')}
      className={quietButton}
    >
      {label}
    </button>
  );

  return (
    <>
      <h1 className={`${pageTitle} break-words`}>{order.customerName}</h1>
      <p className="mt-1 text-[var(--color-muted)]">
        Đơn {order.orderNumber}, đặt {formatOrderTime(order.createdAt)}
        {order.source && order.source !== 'WEB' && ' · ' + manualSourceLabel[order.source]}
      </p>
      {((isCod && stage !== 'DONE') || order.paymentMethod === 'BANK_TRANSFER') && (
        <Link href={reconciliationHref}
          className={`inline-flex min-h-11 items-center font-medium text-[var(--color-brand)] underline ${focusRing}`}>
          Đối soát tiền đơn này
        </Link>
      )}

      {stage !== 'CANCELLED' && stage !== 'REFUND' && stage !== 'RETURNING' && <Steps stage={stage} />}

      <div role="status">
        {done && (
          <p className="mt-4 max-w-2xl rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] px-4 py-3 font-medium">
            {done}
          </p>
        )}
      </div>

      <div className="mt-4 grid max-w-5xl items-start gap-8 lg:grid-cols-[1.15fr_1fr]">
        <div className="grid gap-4">
          <section
            aria-label="Việc cần làm"
            className={cn(
              'gap-4 rounded-[var(--radius-surface)] p-4 sm:p-5',
              stage === 'RETURNING' && !error ? 'hidden' : 'grid',
              stage === 'REFUND'
                ? 'bg-[var(--color-accent-warm)]'
                : 'bg-[var(--color-surface-subtle)]'
            )}
          >
            {stage === 'CALL' && (
              <>
                <h2 className={heading}>Gọi cho khách để chốt đơn</h2>
                <CustomerNote order={order} />
                <ContactButtons phone={order.customerPhone} />
                <FeeForm
                  order={order}
                  weight={weight}
                  submitLabel="Khách chốt, nhận đơn"
                  isBusy={isBusy}
                  onSubmit={(fee) =>
                    run(
                      () => confirmOrder(order.id, fee),
                      'Đã nhận đơn. Giờ gói hàng và gửi đi.'
                    )
                  }
                />
                {cancelButton('Khách không lấy, hủy đơn')}
              </>
            )}

            {stage === 'SEND' && (
              <>
                <h2 className={heading}>Gói hàng và gửi đi</h2>
                <CustomerNote order={order} />
                {isUnpaid && !order.shippingFeeConfirmed ? (
                  <FeeForm
                    order={order}
                    weight={weight}
                    submitLabel="Lưu phí ship"
                    isBusy={isBusy}
                    onSubmit={(fee) =>
                      run(
                        () => saveShippingFee(order.id, fee),
                        'Đã lưu phí ship.'
                      )
                    }
                  />
                ) : (
                  <>
                    <Payment order={order} />
                    {isUnpaid && order.paymentMethod === 'BANK_TRANSFER' && paidButton(mainButton)}
                    {isUnpaid && (
                      <details>
                        <summary
                          className={`flex min-h-12 cursor-pointer items-center rounded-[var(--radius-control)] font-medium text-[var(--color-brand)] underline ${focusRing}`}
                        >
                          Sửa phí ship ({formatShippingFee(order)})
                        </summary>
                        <div className="pt-2">
                          <FeeForm
                            key={order.shippingFee}
                            order={order}
                            weight={weight}
                            submitLabel="Lưu phí ship"
                            isBusy={isBusy}
                            onSubmit={(fee) =>
                              run(
                                () => saveShippingFee(order.id, fee),
                                'Đã lưu phí ship.'
                              )
                            }
                          />
                        </div>
                      </details>
                    )}
                  </>
                )}
                {cancelButton('Khách không lấy, hủy đơn')}
              </>
            )}

            {stage === 'SHIPPING' && (
              <>
                <h2 className={heading}>Hàng đang trên đường</h2>
                <Payment order={order} />
                <button
                  type="button"
                  onClick={() => setQuestion('delivered')}
                  className={mainButton}
                >
                  {isUnpaid && !isCod
                    ? `Khách đã nhận và trả ${total}`
                    : 'Khách đã nhận hàng'}
                </button>
                {isUnpaid &&
                  order.paymentMethod === 'BANK_TRANSFER' &&
                  paidButton(`${outlineButton} bg-white`)}
                <button type="button" className={quietButton} disabled={isBusy} onClick={() => setQuestion('failed')}>
                  Báo giao thất bại
                </button>
              </>
            )}

            {stage === 'REFUND' && (
              <>
                <h2 className={heading}>Trả lại khách {total}</h2>
                <p>
                  Khách đã trả tiền mà đơn bị hủy. Trả lại xong thì bấm nút
                  dưới.
                </p>
                <ContactButtons phone={order.customerPhone} />
                <button
                  type="button"
                  aria-disabled={isBusy}
                  onClick={() =>
                    run(
                      () => changeOrder(order.id, 'CANCELLED', 'REFUNDED'),
                      `Đã ghi nhận trả lại khách ${total}.`
                    )
                  }
                  className={mainButton}
                >
                  Đã trả lại tiền
                </button>
              </>
            )}

            {stage === 'DONE' && (
              <>
                <h2 className={heading}>
                  {isCod ? (codWaiting ? 'Đã giao · Chờ tiền COD' : 'Đã giao') :
                    (isUnpaid ? `Chưa thu ${total}` : 'Đơn đã xong')}
                </h2>
                {isCod ? (
                  <>
                    <p>{codWaiting ? 'Ghi số tiền thực nhận khi hãng giao chuyển tiền.' :
                      order.paymentStatus === 'PAID' ? 'Đã ghi nhận đủ tiền COD.' : 'Đã ghi nhận hoàn tiền.'}</p>
                    <Link href={reconciliationHref} className={codWaiting ? mainButton : outlineButton}>
                      Đối soát tiền COD
                    </Link>
                  </>
                ) : isUnpaid ? (
                  paidButton(mainButton)
                ) : (
                  <p>Khách đã nhận hàng và trả đủ {total}.</p>
                )}
                <a href="#doi-tra" className={outlineButton}>Đổi trả theo món</a>
              </>
            )}

            {stage === 'CANCELLED' && (
              <>
                <h2 className={heading}>Đơn đã hủy</h2>
                <p>
                  {failure ? 'Kết quả kiểm hàng hoàn đã được lưu theo SKU.' : 'Hàng đã cộng lại vào kho.'}
                  {order.paymentStatus === 'REFUNDED' &&
                    ` Đã trả lại khách ${total}.`}
                </p>
              </>
            )}

            {error && (
              <div role="alert" className={`${errorBox} border-2 border-white`}>
                {error}
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className={`${outlineButton} mt-3 flex bg-white`}
                >
                  Tải lại trang
                </button>
              </div>
            )}
          </section>
          {failure && <FailedDeliveryPanel order={order} failure={failure} onChange={setFailure} />}
          {(stage === 'SEND' || stage === 'SHIPPING' || stage === 'DONE' || failure) && (
            <ShipmentEditor order={order} busy={isBusy} onSent={() => {
              void run(() => fetchOrder(order.id), 'Đã bàn giao hàng. Đơn đang giao.');
            }} />
          )}
        </div>

        <div className="grid gap-8">
          {/* Gọi khách thì đọc lại hàng trước, gói gửi thì cần địa chỉ trước. */}
          {stage === 'CALL' && <Goods order={order} />}
          <Receiver order={order} stage={stage} />
          {stage !== 'CALL' && <Goods order={order} />}
        </div>
      </div>

      {stage === 'DONE' && <div className="mt-6 max-w-5xl"><OrderReturnsPanel key={order.paymentStatus} orderId={order.id} /></div>}

      {question === 'cancel' && (
        <ConfirmDialog
          title="Hủy đơn này?"
          confirmLabel="Hủy đơn"
          onClose={() => setQuestion(null)}
          onConfirm={() =>
            run(() => changeOrder(order.id, 'CANCELLED'), 'Đã hủy đơn.')
          }
        >
          Hàng trong đơn sẽ cộng lại vào kho. Đơn đã hủy thì không mở lại được.
        </ConfirmDialog>
      )}
      {question === 'failed' && (
        <ConfirmDialog title="Xác nhận giao thất bại?" confirmLabel="Chuyển sang Hàng hoàn"
          onClose={() => setQuestion(null)}
          onConfirm={() => run(async () => {
            const reported = await reportFailedDelivery(order.id);
            const updated = await fetchOrder(order.id);
            setFailure(reported);
            return updated;
          }, 'Đã đưa đơn vào mục Hàng hoàn.')}>
          Đơn sẽ chuyển sang Hàng hoàn. Chỉ cộng lại các món còn bán được sau khi hàng về và đã kiểm.
        </ConfirmDialog>
      )}
      {question === 'delivered' && (
        <ConfirmDialog
          title={isUnpaid && !isCod ? `Đã cầm đủ ${total}?` : 'Khách đã nhận hàng?'}
          confirmLabel={isCod ? 'Xác nhận đã giao' : 'Đúng, xong đơn này'}
          onClose={() => setQuestion(null)}
          onConfirm={() =>
            run(
              () =>
                changeOrder(
                  order.id,
                  'DELIVERED',
                  isUnpaid && !isCod ? 'PAID' : undefined
                ),
              'Đã xác nhận khách nhận hàng.'
            )
          }
        >
          {codWaiting ? 'Tiền COD sẽ được ghi nhận khi đối soát với hãng giao.' : 'Đơn sẽ chuyển sang Đã giao.'}
        </ConfirmDialog>
      )}
    </>
  );

}

function Steps({ stage }: { stage: OrderStage }) {
  const current = steps.findIndex((step) => step.stage === stage);
  return (
    <ol className="mt-4 grid max-w-2xl grid-cols-4 gap-1.5">
      {steps.map(({ label }, index) => (
        <li
          key={label}
          aria-current={index === current ? 'step' : undefined}
          className={cn(
            'border-t-[6px] pt-1.5 text-[15px] leading-tight',
            index <= current
              ? 'border-[var(--color-brand)]'
              : 'border-[var(--color-brand-soft)] text-[var(--color-muted)]',
            index === current && 'font-bold text-[var(--color-brand)]'
          )}
        >
          {label}
        </li>
      ))}
    </ol>
  );
}

function CustomerNote({ order }: { order: Order }) {
  if (!order.orderNotes) return null;
  return (
    <p className="break-words rounded-[var(--radius-control)] bg-white px-4 py-3">
      <strong>Khách dặn:</strong> {order.orderNotes}
    </p>
  );
}

function Payment({ order }: { order: Order }) {
  const total = formatVND(order.totalAmount);
  if (order.paymentStatus === 'PAID')
    return <p className="text-lg">Khách đã trả đủ {total}. Không thu thêm.</p>;
  return (
    <p className="text-lg">
      {order.paymentMethod === 'BANK_TRANSFER'
        ? 'Khách hẹn chuyển khoản '
        : 'Thu khi giao '}
      <strong className="text-[var(--color-price)]">{total}</strong>
    </p>
  );
}

function Receiver({ order, stage }: { order: Order; stage: OrderStage }) {
  const canSend = stage === 'SEND' || stage === 'SHIPPING';
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);

  return (
    <section>
      <h2 className={heading}>Người nhận</h2>
      <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 break-words text-[17px]">
        <dt>Họ tên</dt>
        <dd className="font-bold">{order.customerName}</dd>
        <dt>Điện thoại</dt>
        <dd className="font-bold">{formatPhone(order.customerPhone)}</dd>
        <dt>Địa chỉ</dt>
        <dd>
          {formatShippingAddress(order)}
          {order.deliveryPoint && (
            <a
              className="mt-1 block font-semibold underline"
              href={`https://www.google.com/maps/search/?api=1&query=${order.deliveryPoint.latitude}%2C${order.deliveryPoint.longitude}`}
              target="_blank"
              rel="noreferrer"
            >
              Xem ghim giao hàng
            </a>
          )}
        </dd>
        {order.customerEmail && (
          <>
            <dt>Email</dt>
            <dd>
              <a
                href={`mailto:${order.customerEmail}`}
                className={`rounded-sm underline ${focusRing}`}
              >
                {order.customerEmail}
              </a>
            </dd>
          </>
        )}
        {/* Hai bước gọi và gói hàng đã có lời dặn ở khung việc cần làm. */}
        {order.orderNotes && stage !== 'CALL' && stage !== 'SEND' && (
          <>
            <dt>Khách dặn</dt>
            <dd>{order.orderNotes}</dd>
          </>
        )}
      </dl>
      <div className="mt-3 grid gap-2.5">
        {/* Hai bước này đã có nút gọi ở khung việc cần làm. */}
        {stage !== 'CALL' && stage !== 'REFUND' && (
          <ContactButtons phone={order.customerPhone} />
        )}
        {/* Chưa chốt phí ship thì số tiền thu hộ chưa đúng. */}
        {canSend && order.shippingFeeConfirmed && (
          <button
            type="button"
            onClick={async () =>
              setCopied((await copyText(shippingNote(order))) ? 'yes' : 'no')
            }
            className={`${outlineButton} sm:justify-self-start`}
          >
            Chép địa chỉ và tiền thu hộ
          </button>
        )}
        <p role="status" className="font-medium empty:hidden">
          {copied === 'yes' && 'Đã chép. Dán vào chỗ cần gửi.'}
          {copied === 'no' &&
            'Máy không cho chép. Giữ tay vào địa chỉ để chép.'}
        </p>
      </div>
    </section>
  );
}

function Goods({ order }: { order: Order }) {
  return (
    <section>
      <h2 className={heading}>Hàng trong đơn</h2>
      <ul className="mt-1">
        {order.items.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-3 border-b-2 border-[var(--color-brand-soft)] py-2.5"
          >
            <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-control)] bg-[var(--color-brand-soft)]">
              {item.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={pictureAt(item.thumbnailUrl, 200)}
                  alt=""
                  width={64}
                  height={64}
                  className="h-full w-full object-cover"
                />
              ) : (
                <GoodsArt
                  name={pickGoodsArt(item.productName, '')}
                  className="h-12 w-12"
                />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block break-words font-medium leading-snug">
                {item.productName}
              </span>
              {hasOwnTitle(item.variantTitle, item.productName) && (
                <span className="block text-[15px]">{item.variantTitle}</span>
              )}
              <span className="block text-[15px] text-[var(--color-muted)]">
                {formatVND(item.unitPrice)}
              </span>
            </span>
            <strong className="shrink-0 text-xl">×{item.quantity}</strong>
          </li>
        ))}
      </ul>
      <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1.5 text-[17px]">
        <dt>Tiền hàng</dt>
        <dd className="text-right">{formatVND(order.subtotal)}</dd>
        {order.discountAmount > 0 && (
          <>
            <dt>Giảm</dt>
            <dd className="text-right">-{formatVND(order.discountAmount)}</dd>
          </>
        )}
        <dt>Phí ship</dt>
        <dd className="text-right">
          {order.shippingFeeConfirmed ? formatShippingFee(order) : 'Chưa tính'}
        </dd>
        <dt className="font-bold">Tổng</dt>
        <dd className="text-right font-bold text-[var(--color-price)]">
          {formatVND(order.totalAmount)}
        </dd>
      </dl>
    </section>
  );
}
