import { adminRequest } from '@/features/admin/request';
import type { Page } from '@/features/admin/use-paged-list';

export type ChangeKind = 'PRICE' | 'STOCK' | 'ORDER_CANCELLED' | 'PROMOTION' | 'PAYMENT_SETTINGS';

export interface ShopChange {
  id: number;
  kind: ChangeKind;
  actorName: string;
  subject: string;
  targetId: number | null;
  oldValue: number | null;
  newValue: number | null;
  changedAt: string;
}

export const fetchChanges = (kind: ChangeKind | undefined, page: number) =>
  adminRequest<Page<ShopChange>>(
    `/changes?${new URLSearchParams({ page: String(page), ...(kind && { kind }) })}`
  );
