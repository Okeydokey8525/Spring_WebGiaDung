import { getCsrfToken } from '@/lib/auth/client';
import type {
  Cart,
  AddToCartPayload,
  UpdateCartItemPayload,
} from '../model/cart';

const CART_STORAGE_KEY = 'homestore_cart_token';
const CART_API_ROOT = '/api/backend/v1/cart';

export function getStoredCartToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(CART_STORAGE_KEY);
}

export function setStoredCartToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CART_STORAGE_KEY, token);
}

export async function fetchCart(): Promise<Cart> {
  try {
    const token = getStoredCartToken();
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) {
      headers['X-Cart-Token'] = token;
    }

    const response = await fetch(CART_API_ROOT, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers,
    });

    const respToken = response.headers.get('X-Cart-Token');
    if (respToken) {
      setStoredCartToken(respToken);
    }

    if (!response.ok) {
      return {
        id: null,
        sessionToken: token || '',
        currency: 'VND',
        itemCount: 0,
        subtotal: 0,
        items: [],
      };
    }

    return (await response.json()) as Cart;
  } catch {
    return {
      id: null,
      sessionToken: '',
      currency: 'VND',
      itemCount: 0,
      subtotal: 0,
      items: [],
    };
  }
}

export async function addToCart(payload: AddToCartPayload): Promise<Cart> {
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

  const response = await fetch(`${CART_API_ROOT}/items`, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers,
    body: JSON.stringify(payload),
  });

  const respToken = response.headers.get('X-Cart-Token');
  if (respToken) {
    setStoredCartToken(respToken);
  }

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể thêm sản phẩm vào giỏ hàng');
  }

  return (await response.json()) as Cart;
}

export async function updateCartItem(
  itemId: number,
  payload: UpdateCartItemPayload
): Promise<Cart> {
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

  const response = await fetch(`${CART_API_ROOT}/items/${itemId}`, {
    method: 'PUT',
    credentials: 'include',
    cache: 'no-store',
    headers,
    body: JSON.stringify(payload),
  });

  const respToken = response.headers.get('X-Cart-Token');
  if (respToken) {
    setStoredCartToken(respToken);
  }

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể cập nhật giỏ hàng');
  }

  return (await response.json()) as Cart;
}

export async function removeCartItem(itemId: number): Promise<Cart> {
  const csrf = await getCsrfToken();
  const token = getStoredCartToken();

  const headers: Record<string, string> = {
    Accept: 'application/json',
    [csrf.headerName]: csrf.token,
  };
  if (token) {
    headers['X-Cart-Token'] = token;
  }

  const response = await fetch(`${CART_API_ROOT}/items/${itemId}`, {
    method: 'DELETE',
    credentials: 'include',
    cache: 'no-store',
    headers,
  });

  const respToken = response.headers.get('X-Cart-Token');
  if (respToken) {
    setStoredCartToken(respToken);
  }

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể xóa sản phẩm');
  }

  return (await response.json()) as Cart;
}

export async function clearCart(): Promise<Cart> {
  const csrf = await getCsrfToken();
  const token = getStoredCartToken();

  const headers: Record<string, string> = {
    Accept: 'application/json',
    [csrf.headerName]: csrf.token,
  };
  if (token) {
    headers['X-Cart-Token'] = token;
  }

  const response = await fetch(CART_API_ROOT, {
    method: 'DELETE',
    credentials: 'include',
    cache: 'no-store',
    headers,
  });

  const respToken = response.headers.get('X-Cart-Token');
  if (respToken) {
    setStoredCartToken(respToken);
  }

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể xóa giỏ hàng');
  }

  return (await response.json()) as Cart;
}
