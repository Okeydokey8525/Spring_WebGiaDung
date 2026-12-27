import { adminRequest } from '@/features/admin/request';
import type { Page } from '@/features/admin/use-paged-list';

/** Một người mua là một số điện thoại, có tài khoản trên web hay không cũng được. */
export interface Buyer {
  phone: string;
  name: string;
  ward: string;
  province: string;
  orders: number;
  cancelled: number;
  spent: number;
  lastOrderAt: string;
  accountEmail: string | null;
}

export interface CustomerAccount {
  id: number;
  fullName: string;
  email: string;
  active: boolean;
  totalOrders: number;
  totalSpent: number;
  createdAt: string;
}

const search = (q: string, page: number) =>
  new URLSearchParams({ q, page: String(page) });

export const fetchBuyers = (q: string, page: number) =>
  adminRequest<Page<Buyer>>(`/customers/buyers?${search(q, page)}`);

export const fetchCustomerAccounts = (q: string, page: number) =>
  adminRequest<Page<CustomerAccount>>(`/customers?${search(q, page)}`);

export const updateAdminCustomerStatus = (id: number, active: boolean) =>
  adminRequest<unknown>(`/customers/${id}/status`, {
    method: 'PUT',
    body: { active },
  });
