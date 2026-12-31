import { adminRequest } from '@/features/admin/request';
import type { StockReceiptResult } from './goods-api';

export interface SupplierInput {
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  active: boolean;
}

export interface Supplier extends SupplierInput { id: number }

export interface ReceiptLine { sku: string; quantity: number; unitCost: number }

export interface ReceiptBatch {
  code: string;
  supplierName: string;
  totalCost: number;
  items: StockReceiptResult[];
  alreadyReceived: boolean;
}

export interface CountInput { sku: string; counted: number }

export interface CountRow extends CountInput {
  product: string;
  kind: string;
  before: number;
  reserved: number;
  difference: number;
  canConfirm: boolean;
  inventoryUpdatedAt: string | null;
}

export interface CountHistory extends Omit<CountRow, 'canConfirm' | 'inventoryUpdatedAt'> {
  code: string;
  note: string | null;
  actor: string | null;
  countedAt: string;
}

interface CountResult { code: string; rows: CountRow[]; alreadyConfirmed: boolean }

const path = '/goods/warehouse';

export const fetchSuppliers = (q: string, page: number, activeOnly = false) =>
  adminRequest<Supplier[]>(path + '/suppliers?' + new URLSearchParams({ q, page: String(page), activeOnly: String(activeOnly) }));

export const saveSupplier = (supplier: SupplierInput, id?: number) =>
  adminRequest<Supplier>(path + '/suppliers' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: supplier });

export const receiveBatch = (receiptCode: string, supplierId: number, rows: ReceiptLine[]) =>
  adminRequest<ReceiptBatch>(path + '/receipt-batches', { method: 'POST', body: { receiptCode, supplierId, rows } });

export const previewCount = (rows: CountInput[]) =>
  adminRequest<CountRow[]>(path + '/stock-counts/preview', { method: 'POST', body: { rows } });

export const confirmCount = (countCode: string, note: string, rows: CountRow[]) =>
  adminRequest<CountResult>(path + '/stock-counts', {
    method: 'POST',
    body: { countCode, note, rows: rows.map(({ sku, counted, before, reserved, inventoryUpdatedAt }) =>
      ({ sku, counted, before, reserved, inventoryUpdatedAt })) },
  });

export const fetchCountHistory = (q: string, page: number) =>
  adminRequest<CountHistory[]>(path + '/stock-counts?' + new URLSearchParams({ q, page: String(page) }));
