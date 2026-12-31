import { adminRequest } from '@/features/admin/request';

export type InspectionLine = {
  orderItemId: number;
  sellableQuantity: number;
  damagedQuantity: number;
};

export type FailedDelivery = {
  reportedAt: string;
  reportedBy: string;
  receivedAt: string | null;
  receivedBy: string | null;
  inspectedAt: string | null;
  inspectedBy: string | null;
  note: string | null;
  items: InspectionLine[];
};

const path = (id: number) => `/orders/${id}/failed-delivery`;

export const fetchFailedDelivery = (id: number) => adminRequest<FailedDelivery | undefined>(path(id));

export const reportFailedDelivery = (id: number) =>
  adminRequest<FailedDelivery>(path(id) + '/report', { method: 'PUT' });

export const receiveFailedDelivery = (id: number) =>
  adminRequest<FailedDelivery>(path(id) + '/receive', { method: 'PUT' });

export const inspectFailedDelivery = (id: number, items: InspectionLine[], note: string) =>
  adminRequest<FailedDelivery>(path(id) + '/inspection', { method: 'PUT', body: { items, note } });
