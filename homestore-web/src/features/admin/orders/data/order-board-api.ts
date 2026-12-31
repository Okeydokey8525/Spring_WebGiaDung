import type { Shipment, ShipmentLine } from '../model/shipment';
import { adminRequest } from '@/features/admin/request';
import type {
  Order,
  OrderSource,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '@/features/order/model/order';

export type OrderTab = 'todo' | 'send' | 'shipping' | 'returning' | 'done' | 'cancelled' | 'all';

/** Việc shop phải làm tiếp. REFUND: đơn hủy sau khi khách đã trả tiền. */
export type OrderStage =
  'CALL' | 'SEND' | 'REFUND' | 'SHIPPING' | 'RETURNING' | 'DONE' | 'CANCELLED';

export interface OrderRow {
  id: number;
  orderNumber: string;
  stage: OrderStage;
  source?: OrderSource;
  customerName: string;
  customerPhone: string;
  ward: string | null;
  province: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  shippingFeeConfirmed: boolean;
  createdAt: string;
  goods: string;
  imageUrl: string | null;
  shipment: Shipment;
}

export interface OrderBoard {
  items: OrderRow[];
  total: number;
  counts: Record<
    'call' | 'send' | 'refund' | 'shipping' | 'returning' | 'done' | 'cancelled',
    number
  >;
}

export interface PackageWeight {
  grams: number;
  /** Tên các món chưa cân, nên `grams` còn thiếu. */
  notWeighed: string[];
}

export function fetchOrderBoard(
  tab: OrderTab,
  query: string,
  page: number,
  size: number
): Promise<OrderBoard> {
  const params = new URLSearchParams({
    tab,
    q: query,
    page: String(page),
    size: String(size),
  });
  return adminRequest(`/orders/board?${params}`);
}

export const fetchOrder = (id: number) => adminRequest<Order>(`/orders/${id}`);

export const fetchShipment = (id: number) => adminRequest<Shipment>(`/orders/${id}/shipment`);

export const saveShipments = (orders: ShipmentLine[], batch: string | null, allowUnpaidTransfer: boolean) =>
  adminRequest<void>('/orders/shipments', { method: 'PUT', body: { orders, batch, allowUnpaidTransfer } });

export interface PackingSlip {
  id: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  address: string;
  orderNotes: string | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  codAmount: number | null;
  shipment: Shipment;
  items: { productName: string; variantTitle: string; sku: string; quantity: number }[];
}

export const fetchPacking = (ids: string, batch: string) => {
  const params = new URLSearchParams();
  if (ids) params.set('ids', ids);
  if (batch) params.set('batch', batch);
  return adminRequest<{ orders: PackingSlip[]; cancelledCount: number }>('/orders/packing?' + params);
};

export const fetchPackageWeight = (id: number) =>
  adminRequest<PackageWeight>(`/orders/${id}/weight`);

/** Khách đã chốt: lưu phí ship và nhận đơn trong một bước. */
export const confirmOrder = (id: number, shippingFee: number) =>
  adminRequest<Order>(`/orders/${id}/confirm`, {
    method: 'PUT',
    body: { shippingFee },
  });

export const saveShippingFee = (id: number, shippingFee: number) =>
  adminRequest<Order>(`/orders/${id}/shipping-fee`, {
    method: 'PUT',
    body: { shippingFee },
  });

/** Bỏ trống `paymentStatus` thì tình trạng trả tiền giữ nguyên. */
export const changeOrder = (
  id: number,
  orderStatus: OrderStatus,
  paymentStatus?: PaymentStatus
) =>
  adminRequest<Order>(`/orders/${id}/status`, {
    method: 'PUT',
    body: { orderStatus, paymentStatus },
  });
