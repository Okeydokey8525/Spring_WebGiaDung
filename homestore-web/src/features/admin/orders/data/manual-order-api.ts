import { adminRequest } from '@/features/admin/request';
import type { Order } from '@/features/order/model/order';

export interface ManualItem {
  variantId: number;
  sku: string;
  product: string;
  variant: string;
  thumbnailUrl: string | null;
  price: number;
  available: number;
}

export type ManualSource = 'PHONE' | 'ZALO';
export const manualSourceLabel: Record<ManualSource, string> = { PHONE: 'Điện thoại', ZALO: 'Zalo' };

export interface ManualOrderDetails {
  source: ManualSource;
  customerName: string;
  customerPhone: string;
  shippingAddressLine1: string;
  shippingWard: string;
  shippingProvince: string;
  orderNotes: string;
  paymentMethod: 'COD' | 'BANK_TRANSFER';
}

export const searchManualItems = (q: string) =>
  adminRequest<ManualItem[]>('/orders/manual/items?' + new URLSearchParams({ q }));

export const createManualOrder = (
  requestId: string, details: ManualOrderDetails, shippingFee: number,
  items: { variantId: number; quantity: number; expectedPrice: number }[]
) => adminRequest<Order>('/orders/manual', { method: 'POST', body: { requestId, ...details, shippingFee, items } });
