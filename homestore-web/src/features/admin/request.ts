import { getCsrfToken } from '@/lib/auth/client';

const ADMIN_ROOT = '/api/backend/v1/admin';

/** Thông báo trong lỗi này viết cho chủ shop đọc, hiện thẳng lên màn hình được. */
export class AdminError extends Error {}

export async function adminRequest<T>(
  path: string,
  { method = 'GET', body }: { method?: string; body?: unknown } = {}
): Promise<T> {
  let response: Response;
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (method !== 'GET') {
      const csrf = await getCsrfToken();
      headers[csrf.headerName] = csrf.token;
    }
    if (body !== undefined && !(body instanceof FormData))
      headers['Content-Type'] = 'application/json';

    response = await fetch(`${ADMIN_ROOT}${path}`, {
      method,
      credentials: 'include',
      cache: 'no-store',
      headers,
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new AdminError('Mạng đang chậm hoặc mất. Kiểm tra mạng rồi bấm lại.');
  }

  if (response.status === 204) return undefined as T;
  if (response.ok) return (await response.json()) as T;
  if (response.status === 401)
    throw new AdminError(
      'Đã hết phiên đăng nhập. Tải lại trang để đăng nhập lại.'
    );
  // Bị từ chối vì quyền vừa đổi, hoặc vì phiên hết hạn giữa lúc lấy mã CSRF và lúc gửi.
  if (response.status === 403)
    throw new AdminError(
      'Tài khoản này không được làm việc này. Tải lại trang, vẫn vậy thì hỏi quản trị viên.'
    );

  const problem = (await response.json().catch(() => null)) as {
    detail?: string;
    errors?: Record<string, string>;
  } | null;
  if (response.status < 500 && problem) {
    const messages = Object.values(problem.errors ?? {});
    if (messages.length > 0)
      throw new AdminError([...new Set(messages)].join(' '));
    if (problem.detail) throw new AdminError(problem.detail);
  }
  throw new AdminError('Máy chủ đang trục trặc. Đợi một lát rồi bấm lại.');
}
