import { adminRequest } from '@/features/admin/request';

export type SalesPeriod = 'day' | 'week' | 'last-30-days' | 'month' | 'last-month' | 'year';

export interface SalesBar {
  /** Ngày đầu của cột, dạng 2026-12-24. */
  start: string;
  sales: number;
  refunded: number;
  netSales: number;
  orders: number;
}

export interface BestSeller {
  id: number;
  name: string;
  imageUrl: string | null;
  quantity: number;
  sales: number;
  /** null: món đã gỡ khỏi shop. */
  left: number | null;
  soldOut: boolean;
  runningLow: boolean;
}

/** Tiền ở đây là tiền hàng, không có phí ship. Các ngày `to` tính cả ngày đó. */
export interface Sales {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  sales: number;
  refunded: number;
  netSales: number;
  notPaid: number;
  orders: number;
  previousSales: number;
  previousNetSales: number;
  cancelled: number;
  waiting: { orders: number; amount: number };
  byMonth: boolean;
  bars: SalesBar[];
  bestSellers: BestSeller[];
  totalProductViews: number;
  mostViewed: { id: number; name: string; slug: string; views: number }[];
}

export const fetchSales = (period: SalesPeriod) =>
  adminRequest<Sales>(`/sales?period=${period}`);
