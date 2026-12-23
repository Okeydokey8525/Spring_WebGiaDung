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

const RECENT_ORDER_KEY = 'homestore_recent_order';

/** Kept for this browser tab only, so the page after checkout does not ask for the phone again. */
export function rememberRecentOrder(orderNumber: string, phone: string): void {
  try {
    sessionStorage.setItem(RECENT_ORDER_KEY, JSON.stringify({ orderNumber, phone }));
  } catch {
    // Storage may be blocked; the order page then asks for the phone number.
  }
}

export function getRecentOrderPhone(orderNumber: string): string | null {
  try {
    const recent = JSON.parse(sessionStorage.getItem(RECENT_ORDER_KEY) ?? 'null');
    return recent?.orderNumber === orderNumber ? recent.phone : null;
  } catch {
    return null;
  }
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  const problem = await response.json().catch(() => null);
  const fieldError = Object.values(problem?.errors ?? {})[0];
  return typeof fieldError === 'string' ? fieldError : problem?.detail || fallback;
}

/** For customers without an account: the order number and the phone used to place it must both match. */
export async function lookupOrder(orderNumber: string, phone: string): Promise<Order> {
  const csrf = await getCsrfToken();
  const response = await fetch(`${ORDERS_API_ROOT}/lookup`, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ orderNumber, phone }),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, 'Không tra cứu được đơn hàng. Vui lòng thử lại.')
    );
  }

  return (await response.json()) as Order;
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
    throw new Error(
      await readErrorMessage(response, 'Không thể xử lý đặt hàng. Vui lòng thử lại.')
    );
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
