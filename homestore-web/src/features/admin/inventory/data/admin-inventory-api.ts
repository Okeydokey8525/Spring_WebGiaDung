import { getCsrfToken } from '@/lib/auth/client';

const ADMIN_INVENTORY_ROOT = '/api/backend/v1/admin/inventory';

export type InventoryStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface InventoryItemResponse {
  id: number;
  variantId: number;
  sku: string;
  quantityOnHand: number;
  reservedQuantity: number;
  availableQuantity: number;
  lowStockThreshold: number;
  allowBackorder: boolean;
  status: InventoryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateInventoryPayload {
  quantityOnHand: number;
  reservedQuantity?: number;
  lowStockThreshold: number;
  allowBackorder: boolean;
}

export async function fetchAdminInventory(): Promise<InventoryItemResponse[]> {
  try {
    const response = await fetch(ADMIN_INVENTORY_ROOT, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return [];
    }

    return (await response.json()) as InventoryItemResponse[];
  } catch {
    return [];
  }
}

export async function fetchAdminLowStockInventory(): Promise<InventoryItemResponse[]> {
  try {
    const response = await fetch(`${ADMIN_INVENTORY_ROOT}/low-stock`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return [];
    }

    return (await response.json()) as InventoryItemResponse[];
  } catch {
    return [];
  }
}

export async function fetchAdminVariantStock(variantId: number): Promise<InventoryItemResponse> {
  const response = await fetch(`${ADMIN_INVENTORY_ROOT}/variants/${variantId}`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error('Không đọc được tồn kho hiện tại');
  }

  return (await response.json()) as InventoryItemResponse;
}

export async function adjustAdminStock(
  variantId: number,
  delta: number
): Promise<InventoryItemResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `${ADMIN_INVENTORY_ROOT}/variants/${variantId}/adjust`,
    {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        [csrf.headerName]: csrf.token,
      },
      body: JSON.stringify({ delta }),
    }
  );

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể điều chỉnh tồn kho');
  }

  return (await response.json()) as InventoryItemResponse;
}

export async function updateAdminInventory(
  variantId: number,
  payload: UpdateInventoryPayload
): Promise<InventoryItemResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `${ADMIN_INVENTORY_ROOT}/variants/${variantId}`,
    {
      method: 'PUT',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        [csrf.headerName]: csrf.token,
      },
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể cập nhật cấu hình tồn kho');
  }

  return (await response.json()) as InventoryItemResponse;
}
