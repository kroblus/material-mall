import apiClient from './client';
import type { ApiId } from './commerce';
import { asArray } from './commerce';
import type { CheckoutQuote, Coupon, CouponPayload } from './catalog';
import { normalizeCheckoutQuote } from './catalog';

export const fetchMerchantCoupons = async (): Promise<Coupon[]> => {
  const response = await apiClient.get<Coupon[]>('/api/merchant/coupons');
  return asArray<Coupon>(response.data);
};

export const createMerchantCoupon = async (payload: CouponPayload): Promise<number> => {
  const response = await apiClient.post<number>('/api/merchant/coupons', payload);
  return response.data;
};

export const updateMerchantCoupon = async (couponId: ApiId, payload: CouponPayload): Promise<number> => {
  const response = await apiClient.put<number>(
    `/api/merchant/coupons/${encodeURIComponent(String(couponId))}`,
    payload,
  );
  return response.data;
};

export const fetchPlatformCoupons = async (): Promise<Coupon[]> => {
  const response = await apiClient.get<Coupon[]>('/api/admin/platform-coupons');
  return asArray<Coupon>(response.data);
};

export const createPlatformCoupon = async (payload: CouponPayload): Promise<number> => {
  const response = await apiClient.post<number>('/api/admin/platform-coupons', payload);
  return response.data;
};

export const updatePlatformCoupon = async (couponId: ApiId, payload: CouponPayload): Promise<number> => {
  const response = await apiClient.put<number>(
    `/api/admin/platform-coupons/${encodeURIComponent(String(couponId))}`,
    payload,
  );
  return response.data;
};

export const fetchCheckoutQuote = async (): Promise<CheckoutQuote> => {
  const response = await apiClient.get<CheckoutQuote>('/api/me/checkout/quote');
  return normalizeCheckoutQuote(response.data);
};
