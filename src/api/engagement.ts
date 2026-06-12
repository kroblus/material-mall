import type { ApiId, Money } from './commerce';
import type { ProductView } from './catalog';

export type QueryPrimitive = string | number | boolean | null | undefined;

export type NotificationType = string;

export type RefundStatus = string;

export type SettlementStatus = string;

export interface Notification {
  notificationId?: number;
  type?: NotificationType;
  title?: string;
  message?: string;
  createdAt?: string;
  readAt?: string | null;
  archivedAt?: string | null;
  [key: string]: unknown;
}

export interface ProductReview {
  reviewId?: number;
  reviewText?: string;
  rating?: number;
  reviewDate?: string;
  product?: number;
  user?: number;
  productName?: string;
  userName?: string;
  userEmail?: string;
  [key: string]: unknown;
}

export interface ProductReviewPayload {
  reviewText?: string;
  rating: number;
  product?: ApiId;
  user?: ApiId;
  [key: string]: unknown;
}

export interface ReviewEligibility {
  eligible: boolean;
  reason?: string;
}

export interface ReviewQuery {
  keyword?: string;
  productId?: ApiId;
  userId?: ApiId;
  rating?: number | string;
  [key: string]: QueryPrimitive;
}

export interface CommissionRate {
  commissionRate: Money;
}

export interface MerchantRefund {
  merchantRefundRecordId?: number;
  refundReference?: string;
  merchantOrderGroupId?: number;
  orderId?: number;
  merchantId?: number;
  merchantName?: string;
  amount?: Money;
  reason?: string;
  status?: RefundStatus;
  providerStatus?: string;
  attempts?: number;
  lastError?: string;
  createdAt?: string;
  completedAt?: string | null;
  [key: string]: unknown;
}

export interface MerchantSettlement {
  merchantOrderGroupId?: number;
  orderId?: number;
  merchantId?: number;
  shopName?: string;
  productSubtotal?: Money;
  merchantDiscount?: Money;
  platformDiscountAllocation?: Money;
  customerPaidAllocation?: Money;
  commissionAmount?: Money;
  merchantReceivable?: Money;
  status?: SettlementStatus;
  profitSharingStatus?: SettlementStatus;
  profitSharingAttempts?: number;
  profitSharingLastError?: string;
  platformSubsidyStatus?: SettlementStatus;
  platformSubsidyAttempts?: number;
  platformSubsidyLastError?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface PaymentAuditEvent {
  auditEventId?: number;
  eventType?: string;
  entityType?: string;
  entityReference?: string;
  details?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface MerchantRefundPayload {
  reason?: string;
}

export interface AdminPayoutMaintenanceResult {
  subsidyRecordsScanned: number;
  profitSharingRecordsScanned: number;
  refundRecordsScanned: number;
  runAt?: string;
}

export type UserActivityProduct = ProductView;

export const toCleanParams = (params: Record<string, QueryPrimitive> = {}): Record<string, string> => {
  const query: Record<string, string> = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query[key] = String(value);
    }
  });
  return query;
};

export const loginRequiredReviewEligibility = (): ReviewEligibility => ({
  eligible: false,
  reason: 'loginRequired',
});

export const normalizeReviewEligibility = (
  value: Partial<ReviewEligibility> | null | undefined,
): ReviewEligibility => ({
  eligible: Boolean(value?.eligible),
  reason: value?.reason,
});
