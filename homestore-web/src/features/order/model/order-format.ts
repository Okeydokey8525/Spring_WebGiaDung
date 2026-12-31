import { formatVND } from '@/lib/format-currency';
import type { Order } from './order';

export function isAwaitingCod(order: Pick<Order, 'paymentMethod' | 'paymentStatus'>): boolean {
  return order.paymentMethod === 'COD' && (order.paymentStatus === 'PENDING' || order.paymentStatus === 'FAILED');
}

export function formatShippingFee(order: Order): string {
  if (!order.shippingFeeConfirmed) return 'Shop báo khi xác nhận';
  return order.shippingFee === 0 ? 'Miễn phí' : formatVND(order.shippingFee);
}

export function formatShippingAddress(order: Order): string {
  return [
    order.shippingAddressLine1,
    order.shippingWard,
    order.shippingDistrict,
    order.shippingProvince,
  ]
    .filter(Boolean)
    .join(', ');
}
