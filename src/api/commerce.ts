export type ApiId = number | string;

export type Money = number | string;

export type OrderStatus = string;

export type DeliveryStatus = string;

export type PaymentChannel = 'NATIVE' | 'H5' | string;

export type WechatPaymentStatus = 'PENDING' | 'PAID' | 'EXPIRED' | 'CANCELLED' | 'FAILED' | string;

export type DeliveryTrackingMode = 'Gps' | 'Demo' | string;

export type PaymentOnboardingStatus = 'NOT_STARTED' | 'PENDING' | 'COMPLETED' | 'REJECTED' | string;

export interface CartItemView {
  cartItemId: number;
  id?: number;
  productId?: number;
  name?: string;
  imageUrl?: string;
  image?: string;
  price?: Money;
  stock?: number;
  quantity?: number;
  merchantId?: number;
  shopName?: string;
  paymentOnboardingStatus?: PaymentOnboardingStatus;
  merchantCheckoutEnabled?: boolean;
  [key: string]: unknown;
}

export interface CartView {
  cartId?: number;
  userId?: number;
  items: CartItemView[];
  [key: string]: unknown;
}

export interface OrderItemView {
  orderDetailId?: number;
  productId?: number;
  name?: string;
  quantity?: number;
  qty?: number;
  price?: Money;
  imageUrl?: string;
  image?: string;
  merchantId?: number;
  shopName?: string;
  fulfillmentStatus?: OrderStatus;
  [key: string]: unknown;
}

export interface DeliveryEvent {
  deliveryEventId?: number;
  status?: DeliveryStatus;
  note?: string;
  createdAt?: string;
  deliveryPersonId?: number;
  deliveryPersonName?: string;
  [key: string]: unknown;
}

export interface DeliveryPackage {
  deliveryPackageId?: number;
  orderId?: number;
  merchantId?: number;
  shopName?: string;
  status?: DeliveryStatus;
  createdAt?: string;
  updatedAt?: string;
  assignedAt?: string;
  deliveredAt?: string;
  deliveryPersonId?: number;
  deliveryPersonName?: string;
  deliveryPersonPhone?: string;
  shippingAddress?: string;
  userId?: number;
  userName?: string;
  items: OrderItemView[];
  events: DeliveryEvent[];
  [key: string]: unknown;
}

export interface OrderView {
  id?: number;
  orderId?: number;
  orderDate?: string;
  purchaseDate?: string;
  totalAmount?: Money;
  amount?: Money;
  status?: OrderStatus;
  orderStatus?: OrderStatus;
  userId?: number;
  userName?: string;
  billingAddress?: string;
  shippingAddress?: string;
  paymentMethod?: string;
  paymentSummary?: string;
  items: OrderItemView[];
  deliveries: DeliveryPackage[];
  [key: string]: unknown;
}

export interface CheckoutOrderPayload {
  shippingAddress?: string;
  billingAddress?: string;
  paymentMethod?: string;
  paymentSummary?: string;
  cartItemIds?: ApiId[];
  [key: string]: unknown;
}

export interface WechatPaymentRequest {
  channel: PaymentChannel;
  shippingAddress: string;
  cartItemIds: ApiId[];
}

export interface PaymentAttempt {
  paymentReference: string;
  provider?: string;
  channel?: PaymentChannel;
  status?: WechatPaymentStatus;
  amount?: Money;
  checkoutUrl?: string;
  expiresAt?: string;
  paidAt?: string | null;
  [key: string]: unknown;
}

export interface AdminPaymentAttempt extends PaymentAttempt {
  providerTransactionId?: string | null;
  orderId?: number | null;
  userId?: number | null;
  userEmail?: string | null;
  createdAt?: string;
  latestAuditEventType?: string | null;
  latestAuditDetails?: string | null;
  latestAuditAt?: string | null;
}

export interface AdminPaymentMaintenanceResult {
  notificationsProcessed: number;
  paymentsReconciled: number;
  runAt?: string;
}

export interface DeliveryPerson {
  deliveryPersonId?: number;
  active?: boolean;
  createdAt?: string;
  trackingEnabled?: boolean;
  trackingMode?: DeliveryTrackingMode;
  user?: number;
  userName?: string;
  email?: string;
  phoneNumber?: string;
  [key: string]: unknown;
}

export interface DeliveryPackageQuery {
  status?: DeliveryStatus;
  deliveryPersonId?: ApiId;
  merchantId?: ApiId;
  userId?: ApiId;
  [key: string]: unknown;
}

export interface DeliveryLocationRequest {
  latitude: Money;
  longitude: Money;
  accuracyMeters?: number;
  source?: string;
}

export interface DeliveryLocationPoint {
  deliveryLocationPointId?: number;
  latitude?: Money;
  longitude?: Money;
  accuracyMeters?: number;
  source?: string;
  recordedAt?: string;
  [key: string]: unknown;
}

export interface DeliveryTracking {
  deliveryPackageId?: number;
  deliveryPersonId?: number;
  deliveryPersonName?: string;
  trackingEnabled?: boolean;
  trackingMode?: DeliveryTrackingMode;
  assignedAt?: string;
  deliveredAt?: string;
  latestLocation?: DeliveryLocationPoint | null;
  locations: DeliveryLocationPoint[];
  [key: string]: unknown;
}

export const asArray = <T>(value: unknown): T[] => (Array.isArray(value) ? value as T[] : []);

export const normalizeCartView = (value: Partial<CartView> | null | undefined): CartView => {
  const source = value ?? {};
  return {
    ...source,
    items: asArray<CartItemView>(source.items),
  };
};

export const normalizeDeliveryPackage = (
  value: Partial<DeliveryPackage> | null | undefined,
): DeliveryPackage => {
  const source = value ?? {};
  return {
    ...source,
    items: asArray<OrderItemView>(source.items),
    events: asArray<DeliveryEvent>(source.events),
  };
};

export const normalizeOrderView = (value: Partial<OrderView> | null | undefined): OrderView => {
  const source = value ?? {};
  return {
    ...source,
    items: asArray<OrderItemView>(source.items),
    deliveries: asArray<DeliveryPackage>(source.deliveries).map(normalizeDeliveryPackage),
  };
};

export const normalizeDeliveryTracking = (
  value: Partial<DeliveryTracking> | null | undefined,
): DeliveryTracking | null => {
  if (!value) return null;
  return {
    ...value,
    locations: asArray<DeliveryLocationPoint>(value.locations),
  };
};
