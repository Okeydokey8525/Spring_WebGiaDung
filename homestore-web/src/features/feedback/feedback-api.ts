import { getCsrfToken } from '@/lib/auth/client';

export interface Entry {
  id: number;
  kind: 'REVIEW' | 'QUESTION' | 'SUPPORT';
  rating: number | null;
  body: string;
  reply: string | null;
  createdAt: string;
  threadId: number | null;
}

export interface Work extends Entry {
  product: string | null;
  customer: string;
  visible: boolean;
  handled: boolean;
  orderId: number | null;
}

export async function feedbackRequest<T>(
  path: string,
  method = 'GET',
  body?: object
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body) {
    const csrf = await getCsrfToken();
    headers['Content-Type'] = 'application/json';
    headers[csrf.headerName] = csrf.token;
  }

  const response = await fetch(`/api/backend/v1/${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    credentials: 'same-origin',
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new Error(problem?.detail || 'Chưa tải được phản hồi. Hãy thử lại.');
  }
  return response.status === 204
    ? (undefined as T)
    : (response.json() as Promise<T>);
}
