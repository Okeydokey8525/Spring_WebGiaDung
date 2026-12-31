import type { Order } from '@/features/order/model/order';
import { formatShippingAddress } from '@/features/order/model/order-format';
import { formatVND } from '@/lib/format-currency';
import type { OrderStage } from '../data/order-board-api';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Phải khớp cách chia ở OrderBoardRepository. */
export function stageOf({ orderStatus, paymentStatus }: Order): OrderStage {
  switch (orderStatus) {
    case 'PENDING':
      return 'CALL';
    case 'CONFIRMED':
    case 'PROCESSING':
      return 'SEND';
    case 'SHIPPED':
      return 'SHIPPING';
    case 'DELIVERED':
      return 'DONE';
    case 'CANCELLED':
      return paymentStatus === 'PAID' ? 'REFUND' : 'CANCELLED';
  }
}

export const formatPhone = (phone: string) =>
  phone.length === 10
    ? `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}`
    : phone;

export const callHref = (phone: string) => `tel:${phone}`;
export const zaloHref = (phone: string) => `https://zalo.me/${phone}`;

function startOfDay(time: Date): number {
  return new Date(
    time.getFullYear(),
    time.getMonth(),
    time.getDate()
  ).getTime();
}

/** "14:05 hôm nay", "14:05 hôm qua", "14:05 ngày 20/12". */
export function formatOrderTime(iso: string, now = new Date()): string {
  const time = new Date(iso);
  const clock = time.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const days = Math.round((startOfDay(now) - startOfDay(time)) / DAY);
  if (days === 0) return `${clock} hôm nay`;
  if (days === 1) return `${clock} hôm qua`;
  return `${clock} ngày ${time.toLocaleDateString('vi-VN', {
    day: 'numeric',
    month: 'numeric',
    ...(time.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  })}`;
}

export function waitingTime(
  iso: string,
  now = Date.now()
): { text: string; isLong: boolean } {
  const waited = Math.max(0, now - new Date(iso).getTime());
  if (waited < HOUR)
    return {
      text: `Chờ ${Math.max(1, Math.floor(waited / 60000))} phút`,
      isLong: false,
    };
  if (waited < DAY)
    return { text: `Chờ ${Math.floor(waited / HOUR)} giờ`, isLong: false };
  return { text: `Chờ ${Math.floor(waited / DAY)} ngày`, isLong: true };
}

/** Khách còn phải trả bao nhiêu lúc nhận hàng. */
export const amountToCollect = (order: Order) =>
  order.paymentMethod === 'COD' && order.paymentStatus === 'PENDING' && order.shippingFeeConfirmed
    ? order.totalAmount : 0;

/** Chữ để dán sang ứng dụng giao hàng hoặc gửi cho người chở hàng. */
export function shippingNote(order: Order): string {
  return [
    order.customerName,
    formatPhone(order.customerPhone),
    formatShippingAddress(order),
    `Hàng: ${order.items.map((item) => `${itemName(item)} ×${item.quantity}`).join(', ')}`,
    `Thu hộ: ${formatVND(amountToCollect(order))}`,
    order.orderNotes && `Khách dặn: ${order.orderNotes}`,
    `Mã đơn: ${order.orderNumber}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function itemName({
  productName,
  variantTitle,
}: Order['items'][number]): string {
  return hasOwnTitle(variantTitle, productName)
    ? `${productName}, ${variantTitle}`
    : productName;
}

/** Món chỉ có một loại thì tên loại không nói thêm gì. */
export const hasOwnTitle = (title: string, productName: string) =>
  Boolean(title) && title !== productName && title !== 'Mặc định';
