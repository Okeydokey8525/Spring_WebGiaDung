import { adminRequest } from '@/features/admin/request';
import type { StaffPart } from '@/lib/auth/types';

export interface StaffAccount {
  id: number;
  fullName: string;
  email: string;
  owner: boolean;
  parts: StaffPart[];
  active: boolean;
  /** Chưa đăng nhập lần đầu, vẫn đang giữ mật khẩu tạm. */
  waitingForFirstLogin: boolean;
}

export interface StaffAccess {
  fullName: string;
  owner: boolean;
  parts: StaffPart[];
}

/** Mật khẩu tạm chỉ có trong câu trả lời này, máy chủ không giữ lại để xem lần sau. */
export interface NewPassword {
  account: StaffAccount;
  temporaryPassword: string;
}

export const fetchStaff = () => adminRequest<StaffAccount[]>('/staff');

export const fetchStaffAccount = (id: number) =>
  adminRequest<StaffAccount>(`/staff/${id}`);

export const createStaff = (email: string, access: StaffAccess) =>
  adminRequest<NewPassword>('/staff', {
    method: 'POST',
    body: { email, access },
  });

export const updateStaff = (id: number, access: StaffAccess) =>
  adminRequest<StaffAccount>(`/staff/${id}`, { method: 'PUT', body: access });

export const setStaffActive = (id: number, active: boolean) =>
  adminRequest<StaffAccount>(`/staff/${id}/status`, {
    method: 'PUT',
    body: { active },
  });

export const resetStaffPassword = (id: number) =>
  adminRequest<NewPassword>(`/staff/${id}/password`, { method: 'POST' });
