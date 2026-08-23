import { getCsrfToken } from '@/lib/auth/client';

const ADMIN_CUSTOMERS_ROOT = '/api/backend/v1/admin/customers';

export interface AdminCustomer {
  id: number;
  fullName: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN';
  active: boolean;
  totalOrders: number;
  totalSpent: number;
  createdAt: string;
}

export async function fetchAdminCustomers(): Promise<AdminCustomer[]> {
  try {
    const response = await fetch(ADMIN_CUSTOMERS_ROOT, {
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

    return (await response.json()) as AdminCustomer[];
  } catch {
    return [];
  }
}

export async function updateAdminCustomerStatus(
  id: number,
  active: boolean
): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_CUSTOMERS_ROOT}/${id}/status`, {
    method: 'PUT',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ active }),
  });

  if (!response.ok && response.status !== 204) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể cập nhật trạng thái người dùng');
  }
}
