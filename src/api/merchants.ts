import apiClient from './client';
import type { ApiId } from './commerce';
import { asArray } from './commerce';
import type { Merchant, MerchantPayload, MerchantStatus, PaymentOnboardingStatus } from './catalog';

export const fetchMerchants = async (): Promise<Merchant[]> => {
  const response = await apiClient.get<Merchant[]>('/api/merchants');
  return asArray<Merchant>(response.data);
};

export const fetchMerchantByUser = async (userId: ApiId): Promise<Merchant> => {
  const response = await apiClient.get<Merchant>(`/api/merchants/user/${encodeURIComponent(String(userId))}`);
  return response.data;
};

export const fetchMerchant = async (merchantId: ApiId): Promise<Merchant> => {
  const response = await apiClient.get<Merchant>(`/api/merchants/${encodeURIComponent(String(merchantId))}`);
  return response.data;
};

export const fetchMerchantPaymentOnboarding = async (): Promise<Merchant> => {
  const response = await apiClient.get<Merchant>('/api/merchant/payment-onboarding');
  return response.data;
};

export const updateMerchant = async (merchantId: ApiId, payload: MerchantPayload): Promise<number> => {
  const response = await apiClient.put<number>(`/api/merchants/${encodeURIComponent(String(merchantId))}`, payload);
  return response.data;
};

export const updateMerchantStatus = async (
  merchantId: ApiId,
  status: MerchantStatus,
  reviewNote = '',
): Promise<number> => {
  const response = await apiClient.put<number>(
    `/api/merchants/${encodeURIComponent(String(merchantId))}/status`,
    { status, reviewNote },
  );
  return response.data;
};

export const updateMerchantPaymentOnboardingStatus = async (
  merchantId: ApiId,
  status: PaymentOnboardingStatus,
  wechatSubMerchantId?: string,
): Promise<number> => {
  const response = await apiClient.put<number>(
    `/api/merchants/${encodeURIComponent(String(merchantId))}/payment-onboarding-status`,
    { status, wechatSubMerchantId },
  );
  return response.data;
};
