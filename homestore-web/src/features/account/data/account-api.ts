import { getCsrfToken } from '@/lib/auth/client';
import type { AuthUser } from '@/lib/auth/types';

export interface UpdateProfilePayload {
  fullName: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export async function updateCustomerProfile(
  payload: UpdateProfilePayload
): Promise<AuthUser> {
  const csrf = await getCsrfToken();

  const response = await fetch('/api/backend/v1/auth/profile', {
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
    throw new Error(err?.detail || 'Không thể cập nhật thông tin cá nhân');
  }

  return (await response.json()) as AuthUser;
}

export async function changeCustomerPassword(
  payload: ChangePasswordPayload
): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch('/api/backend/v1/auth/password', {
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

  if (!response.ok && response.status !== 204) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể đổi mật khẩu');
  }
}
