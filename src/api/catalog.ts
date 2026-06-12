import type { ApiId, Money } from './commerce';
import { asArray } from './commerce';

export type ProductStatus = 'Pending' | 'Approved' | 'Rejected' | string;

export type MerchantStatus = 'Pending' | 'Approved' | 'Rejected' | string;

export type PaymentOnboardingStatus = 'NOT_STARTED' | 'PENDING' | 'COMPLETED' | 'REJECTED' | string;

export type CouponScope = 'PLATFORM' | 'MERCHANT' | string;

export type CouponDiscountType = 'FIXED' | 'PERCENTAGE' | string;

export type QueryPrimitive = string | number | boolean | null | undefined;

export interface ProductQuery {
  status?: ProductStatus;
  merchantId?: ApiId;
  userId?: ApiId;
  [key: string]: QueryPrimitive;
}

export interface ProductView {
  id?: number;
  productId?: number;
  name?: string;
  productName?: string;
  description?: string;
  price?: Money;
  stock?: number;
  stockQuantity?: number;
  lowStockThreshold?: number;
  sales?: number;
  status?: ProductStatus;
  productStatus?: ProductStatus;
  imageUrl?: string;
  productImageUrl?: string;
  categoryId?: number;
  category?: number | string;
  merchantId?: number;
  merchant?: number | null;
  shopName?: string;
  shopStatus?: MerchantStatus;
  merchantStatus?: MerchantStatus;
  paymentOnboardingStatus?: PaymentOnboardingStatus;
  merchantCheckoutEnabled?: boolean;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  [key: string]: unknown;
}

export interface ProductPayload {
  productId?: number;
  productImageUrl?: string;
  productName?: string;
  description?: string;
  price?: string;
  stockQuantity?: number;
  lowStockThreshold?: number;
  sales?: number;
  productStatus?: ProductStatus;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  category?: number;
  merchant?: number | string | null;
  [key: string]: unknown;
}

export interface Merchant {
  merchantId?: number;
  shopName?: string;
  shopPhone?: string;
  shopDescription?: string;
  shopStatus?: MerchantStatus;
  submittedAt?: string;
  reviewedAt?: string;
  reviewNote?: string;
  paymentOnboardingStatus?: PaymentOnboardingStatus;
  wechatSubMerchantId?: string;
  user?: number;
  [key: string]: unknown;
}

export interface MerchantPayload {
  shopName?: string;
  shopPhone?: string;
  shopDescription?: string;
  shopStatus?: MerchantStatus;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  paymentOnboardingStatus?: PaymentOnboardingStatus;
  wechatSubMerchantId?: string | null;
  user?: number;
  [key: string]: unknown;
}

export interface Coupon {
  couponId?: number;
  scope?: CouponScope;
  discountType?: CouponDiscountType;
  name?: string;
  discountValue?: Money;
  minimumSpend?: Money;
  validFrom?: string | null;
  validUntil?: string | null;
  totalUsageLimit?: number | null;
  usedCount?: number;
  perUserUsageLimit?: number | null;
  enabled?: boolean;
  merchantId?: number;
  [key: string]: unknown;
}

export interface CouponPayload {
  name?: string;
  discountType?: CouponDiscountType;
  discountValue?: Money;
  minimumSpend?: Money;
  validFrom?: string | null;
  validUntil?: string | null;
  totalUsageLimit?: number | null;
  perUserUsageLimit?: number | null;
  enabled?: boolean;
  [key: string]: unknown;
}

export interface AppliedCoupon {
  couponId?: number;
  name?: string;
  scope?: CouponScope;
  merchantId?: number;
  discount?: Money;
}

export interface CheckoutQuote {
  subtotal?: Money;
  merchantDiscount?: Money;
  platformDiscount?: Money;
  total?: Money;
  appliedCoupons: AppliedCoupon[];
}

export const toRequestParams = (params: ProductQuery = {}): Record<string, string> => {
  const query: Record<string, string> = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query[key] = String(value);
    }
  });
  return query;
};

export const assertProductList = (value: unknown): ProductView[] => {
  if (!Array.isArray(value)) {
    throw new Error('Product API returned a non-list payload.');
  }
  return value;
};

export const assertProductDetail = (value: unknown): ProductView => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Product detail API returned an invalid payload.');
  }
  return value as ProductView;
};

export const normalizeCheckoutQuote = (
  value: Partial<CheckoutQuote> | null | undefined,
): CheckoutQuote => {
  const source = value ?? {};
  return {
    ...source,
    appliedCoupons: asArray<AppliedCoupon>(source.appliedCoupons),
  };
};

export const mapProductViewToPayload = (
  product: Partial<ProductView> | null | undefined,
  overrides: Partial<ProductView> = {},
): ProductPayload => {
  const next = { ...(product ?? {}), ...overrides };

  return {
    productImageUrl: next.imageUrl || next.productImageUrl || '',
    productName: next.name || next.productName || '',
    description: next.description || '',
    price: String(next.price || 0),
    stockQuantity: Number(next.stock ?? next.stockQuantity ?? 0),
    lowStockThreshold: Number(next.lowStockThreshold ?? 10),
    sales: Number(next.sales ?? 0),
    productStatus: next.status || next.productStatus || 'Pending',
    submittedAt: next.submittedAt ?? null,
    reviewedAt: next.reviewedAt ?? null,
    reviewNote: next.reviewNote ?? null,
    category: Number(next.categoryId ?? next.category),
    merchant: next.merchantId ?? next.merchant ?? null,
  };
};
