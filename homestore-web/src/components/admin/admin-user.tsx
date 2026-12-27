'use client';

import { createContext, useContext } from 'react';
import type { AuthUser } from '@/lib/auth/types';

const AdminUserContext = createContext<AuthUser | null>(null);

export const AdminUserProvider = AdminUserContext.Provider;

/** Người đang đăng nhập trang quản trị. Chỉ dùng bên trong `AdminShell`. */
export function useAdminUser(): AuthUser {
  const user = useContext(AdminUserContext);
  if (!user) throw new Error('useAdminUser phải nằm trong AdminShell');
  return user;
}
