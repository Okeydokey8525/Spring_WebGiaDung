/** ADMIN là chủ shop, làm được mọi việc. STAFF chỉ mở được những phần trong `parts`. */
export type AuthRole = 'CUSTOMER' | 'STAFF' | 'ADMIN';

export type StaffPart =
  | 'ORDERS'
  | 'CUSTOMERS'
  | 'GOODS'
  | 'CATEGORIES'
  | 'NEWS'
  | 'BANNERS'
  | 'PROMOTIONS'
  | 'SALES';

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  role: AuthRole;
  parts: StaffPart[];
  /** Đang giữ mật khẩu tạm do chủ shop cấp, chưa mở được trang quản trị. */
  mustChangePassword: boolean;
}

export const worksForShop = ({ role }: AuthUser) => role !== 'CUSTOMER';

export interface CsrfResponse {
  token: string;
  parameterName: string;
  headerName: string;
}

export interface ApiProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string>;
  requestId?: string;
}
