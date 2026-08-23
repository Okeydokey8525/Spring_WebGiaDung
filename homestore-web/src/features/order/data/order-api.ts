import { getCsrfToken } from '@/lib/auth/client';
import { getStoredCartToken } from '@/features/cart/data/cart-api';
import type { Order, CheckoutPayload } from '../model/order';

const CHECKOUT_API_ROOT = '/api/backend/v1/checkout';
const ORDERS_API_ROOT = '/api/backend/v1/orders';

export interface CustomerOrderPageResponse {
  content: Order[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export async function submitCheckout(payload: CheckoutPayload): Promise<Order> {
  const csrf = await getCsrfToken();
  const token = getStoredCartToken();

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    [csrf.headerName]: csrf.token,
  };
  if (token) {
    headers['X-Cart-Token'] = token;
  }

  const response = await fetch(CHECKOUT_API_ROOT, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể xử lý đặt hàng. Vui lòng thử lại.');
  }

  return (await response.json()) as Order;
}

export async function fetchOrderByOrderNumber(
  orderNumber: string
): Promise<Order | null> {
  try {
    const response = await fetch(
      `${ORDERS_API_ROOT}/${encodeURIComponent(orderNumber)}`,
      {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
        },
      }
    );

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as Order;
  } catch {
    return null;
  }
}

export async function fetchMyOrders({
  page = 0,
  size = 10,
}: {
  page?: number;
  size?: number;
} = {}): Promise<CustomerOrderPageResponse> {
  try {
    const url = new URL(`${ORDERS_API_ROOT}/my-orders`, window.location.origin);
    url.searchParams.set('page', String(page));
    url.searchParams.set('size', String(size));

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

    return (await response.json()) as CustomerOrderPageResponse;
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
