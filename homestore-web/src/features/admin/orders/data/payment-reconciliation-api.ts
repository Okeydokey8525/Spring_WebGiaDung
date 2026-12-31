import { adminRequest } from '@/features/admin/request';
import type { Order } from '@/features/order/model/order';

export const methodLabels = { COD: 'COD', BANK_TRANSFER: 'Chuyển khoản' } as const;

export const reconciliationLabels = {
  UNRECEIVED: 'Chưa nhận',
  SHORT: 'Nhận thiếu',
  OVER: 'Nhận thừa',
  UNVERIFIED: 'Chưa đối soát',
  MATCHED: 'Khớp',
  REFUND_DUE: 'Chờ hoàn',
  FEE_PENDING: 'Chưa chốt phí giao',
  CANCELLED: 'Đơn hủy',
} as const;

export type MatchStatus = keyof typeof reconciliationLabels;

export interface PaymentCheck {
  id: number;
  orderNumber: string;
  method: keyof typeof methodLabels;
  orderStatus: Order['orderStatus'];
  paymentStatus: Order['paymentStatus'];
  createdAt: string;
  carrier: string | null;
  trackingCode: string | null;
  orderTotal: number;
  expectedNet: number | null;
  received: number | null;
  refunded: number;
  actualNet: number | null;
  difference: number | null;
  status: MatchStatus;
  revision: number;
  reference: string | null;
  recordedAt: string | null;
  recordedBy: string | null;
}

export interface ReconciliationFilters {
  q: string;
  method: string;
  status: string;
  from: string;
  to: string;
  awaitingCod: string;
}

interface PaymentChecks {
  items: PaymentCheck[];
  total: number;
  page: number;
  size: number;
}

const path = '/orders/reconciliation';

export function reconciliationParams(filters: ReconciliationFilters) {
  return new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ''));
}

export function fetchPaymentChecks(filters: ReconciliationFilters, page: number) {
  const params = reconciliationParams(filters);
  params.set('page', String(page));
  return adminRequest<PaymentChecks>(path + '?' + params);
}

export function recordPayment(row: PaymentCheck, received: number, reference: string) {
  return adminRequest<PaymentCheck>(path + '/' + row.id, {
    method: 'PUT',
    body: { received, reference, revision: row.revision },
  });
}

export async function exportPaymentChecks(filters: ReconciliationFilters) {
  const response = await fetch('/api/backend/v1/admin' + path + '/export?' + reconciliationParams(filters),
    { cache: 'no-store', credentials: 'include' });
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new Error(problem?.detail || 'Chưa xuất được Excel. Hãy tải lại danh sách và thử lại.');
  }
  const href = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = href;
  link.download = response.headers.get('Content-Disposition')?.match(/filename="?([^";]+)/i)?.[1] ?? 'doi-soat.xlsx';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}
