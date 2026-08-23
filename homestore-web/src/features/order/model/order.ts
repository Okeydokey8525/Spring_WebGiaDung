export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentStatus =
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'REFUNDED';

export type PaymentMethod =
  | 'COD'
  | 'BANK_TRANSFER'
  | 'VNPAY'
  | 'MOMO';

export interface OrderItem {
  id: number;
  variantId: number;
  productId: number;
  productName: string;
  productSlug: string;
  variantTitle: string;
  sku: string;
  thumbnailUrl?: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  attributesJson?: string | null;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId?: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddressLine1: string;
  shippingWard?: string | null;
  shippingDistrict: string;
  shippingProvince: string;
  shippingCountry: string;
  orderNotes?: string | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  currency: string;
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  totalAmount: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutPayload {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddressLine1: string;
  shippingWard?: string;
  shippingDistrict: string;
  shippingProvince: string;
  orderNotes?: string;
  paymentMethod: PaymentMethod;
}
