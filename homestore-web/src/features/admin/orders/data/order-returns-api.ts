import { adminRequest } from '@/features/admin/request';

export type ReturnMode = 'REFUND' | 'EXCHANGE';
export type ReturnStatus = 'OPEN' | 'INSPECTED' | 'COMPLETED' | 'CANCELLED';

export interface Returnable {
  id: number;
  productName: string;
  variantTitle: string;
  sku: string;
  purchased: number;
  remaining: number;
  unitPrice: number;
}

export interface ReturnLine {
  orderItemId: number;
  productName: string;
  variantTitle: string;
  sku: string;
  quantity: number;
  restockQuantity: number | null;
  replacementSku: string | null;
}

export interface ReturnTicket {
  id: number;
  mode: ReturnMode;
  status: ReturnStatus;
  reason: string | null;
  refundAmount: number | null;
  refundLimit: number | null;
  openedAt: string;
  inspectedAt: string | null;
  completedAt: string | null;
  openedBy: string;
  inspectedBy: string | null;
  completedBy: string | null;
  items: ReturnLine[];
}

export interface OrderReturns {
  canOpen: boolean;
  refundedTotal: number;
  items: Returnable[];
  tickets: ReturnTicket[];
}

export interface Replacement {
  sku: string;
  productName: string;
  variantTitle: string;
  available: number;
}

export type Quantity = { orderItemId: number; quantity: number };
type Outgoing = { orderItemId: number; sku: string };

const endpoint = (orderId: number) => '/orders/' + orderId + '/returns';

export const fetchReturns = (orderId: number) => adminRequest<OrderReturns>(endpoint(orderId));

export const openReturn = (orderId: number, requestId: string, mode: ReturnMode, reason: string, items: Quantity[]) =>
  adminRequest<OrderReturns>(endpoint(orderId), { method: 'POST', body: { requestId, mode, reason, items } });

export const fetchReplacement = (orderId: number, sku: string) =>
  adminRequest<Replacement>(endpoint(orderId) + '/sku?' + new URLSearchParams({ sku }));

const update = (orderId: number, id: number, action: string, body?: object) =>
  adminRequest<OrderReturns>(endpoint(orderId) + '/' + id + '/' + action, { method: 'PUT', body });

export const inspectReturn = (orderId: number, id: number, items: Quantity[]) => update(orderId, id, 'inspection', { items });
export const refundReturn = (orderId: number, id: number, amount: number) => update(orderId, id, 'refund', { amount });
export const exchangeReturn = (orderId: number, id: number, items: Outgoing[]) => update(orderId, id, 'exchange', { items });
export const cancelReturn = (orderId: number, id: number) => update(orderId, id, 'cancel');
