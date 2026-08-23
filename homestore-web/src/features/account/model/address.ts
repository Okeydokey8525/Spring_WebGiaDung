export interface CustomerAddress {
  id: string;
  recipientName: string;
  phone: string;
  province: string;
  district: string;
  ward?: string;
  addressLine1: string;
  isDefault: boolean;
  addressType: 'HOME' | 'OFFICE';
}
