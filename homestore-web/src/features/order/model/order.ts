export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export type PaymentMethod = 'COD' | 'BANK_TRANSFER' | 'VNPAY' | 'MOMO';
export type OrderSource = 'WEB' | 'PHONE' | 'ZALO';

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

/** Nơi khách chuyển tiền tới. Shop có thể chỉ đưa ảnh mã QR, hoặc chỉ đưa số tài khoản. */
export interface TransferTarget {
  bankName: string | null;
  accountNumber: string | null;
  accountName: string | null;
  qrImageUrl: string | null;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId?: number | null;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  shippingAddressLine1: string;
  shippingWard?: string | null;
  shippingDistrict?: string | null;
  shippingProvince: string;
  shippingCountry: string;
  deliveryPoint?: DeliveryPoint | null;
  orderNotes?: string | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  source?: OrderSource;
  currency: string;
  subtotal: number;
  shippingFee: number;
  /** false: the shop has not quoted the fee yet, so 0 does not mean free. */
  shippingFeeConfirmed: boolean;
  discountAmount: number;
  totalAmount: number;
  items: OrderItem[];
  /** Null cho tới khi shop báo phí ship, vì trước đó chưa biết tổng tiền. */
  transferTo: TransferTarget | null;
  createdAt: string;
  updatedAt: string;
}

/** Mua thẳng một món từ nút Mua ngay, không đụng tới giỏ. */
export interface BuyNow {
  variantId: number;
  quantity: number;
}

export interface DeliveryPoint {
  latitude: number;
  longitude: number;
}

export interface CheckoutPayload {
  buyNow?: BuyNow;
  cartItemIds?: number[];
  deliveryPoint?: DeliveryPoint;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  shippingAddressLine1: string;
  shippingWard: string;
  shippingProvince: string;
  orderNotes?: string;
  paymentMethod: PaymentMethod;
  /** Same key for every submit of one form, so a repeated click never creates a second order. */
  checkoutKey: string;
  /** What the customer saw; the server refuses the order if the price has changed since. */
  expectedSubtotal: number;
}
