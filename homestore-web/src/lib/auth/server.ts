import 'server-only';

import { cookies } from 'next/headers';
import type { AuthUser } from '@/lib/auth/types';

const apiOrigin = (
  process.env.HOMESTORE_API_ORIGIN ?? 'http://localhost:18080'
).replace(/\/+$/, '');

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const user = value as Partial<AuthUser>;

  return (
    typeof user.id === 'number' &&
    typeof user.fullName === 'string' &&
    typeof user.email === 'string' &&
    (user.role === 'CUSTOMER' ||
      user.role === 'STAFF' ||
      user.role === 'ADMIN') &&
    Array.isArray(user.parts)
  );
}

export async function getServerAuthUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map(({ name, value }) => `${name}=${value}`)
      .join('; ');

    const response = await fetch(`${apiOrigin}/api/v1/auth/me`, {
      method: 'GET',
      cache: 'no-store',
      redirect: 'manual',
      headers: {
        Accept: 'application/json',
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
    });

    if (response.status === 401 || response.status === 403 || !response.ok) {
      return null;
    }

    const payload: unknown = await response.json();

    if (!isAuthUser(payload)) {
      return null;
    }

    return payload;
  } catch {
    // Network error or backend temporarily offline - gracefully treat as unauthenticated
    return null;
  }
}
