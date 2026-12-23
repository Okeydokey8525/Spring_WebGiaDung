import { getCsrfToken } from '@/lib/auth/client';
import type { Order, OrderStatus, PaymentStatus } from '@/features/order/model/order';

const ADMIN_ORDERS_API_ROOT = '/api/backend/v1/admin/orders';

export interface AdminOrderPageResponse {
  content: Order[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export async function fetchAdminOrders({
  status,
  page = 0,
  size = 20,
}: {
  status?: OrderStatus | 'ALL';
  page?: number;
  size?: number;
} = {}): Promise<AdminOrderPageResponse> {
  try {
    const url = new URL(ADMIN_ORDERS_API_ROOT, window.location.origin);
    url.searchParams.set('page', String(page));
    url.searchParams.set('size', String(size));
    if (status && status !== 'ALL') {
      url.searchParams.set('status', status);
    }

    const response = await fetch(url.toString(), {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return {
        content: [],
        totalElements: 0,
        totalPages: 0,
        size,
        number: page,
      };
    }

    return (await response.json()) as AdminOrderPageResponse;
  } catch {
    return {
      content: [],
      totalElements: 0,
      totalPages: 0,
      size,
      number: page,
    };
  }
}

export async function fetchAdminOrder(id: number): Promise<Order | null> {
  try {
    const response = await fetch(`${ADMIN_ORDERS_API_ROOT}/${id}`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as Order;
  } catch {
    return null;
  }
}

/** A fee of 0 means free shipping. */
export async function updateAdminShippingFee(id: number, shippingFee: number): Promise<Order> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_ORDERS_API_ROOT}/${id}/shipping-fee`, {
    method: 'PUT',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ shippingFee }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.errors?.shippingFee || err?.detail || 'Không thể lưu phí ship');
  }

  return (await response.json()) as Order;
}

export async function updateAdminOrderStatus(
  id: number,
  payload: {
    orderStatus: OrderStatus;
    paymentStatus?: PaymentStatus;
  }
): Promise<Order> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_ORDERS_API_ROOT}/${id}/status`, {
    method: 'PUT',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể cập nhật trạng thái đơn hàng');
  }

  return (await response.json()) as Order;
}
