import apiClient from './client';
import type {
  AdminPaymentAttempt,
  AdminPaymentMaintenanceResult,
  ApiId,
  PaymentAttempt,
  WechatPaymentRequest,
} from './commerce';

export const fetchAdminPayments = async (): Promise<AdminPaymentAttempt[]> => {
  const response = await apiClient.get<AdminPaymentAttempt[]>('/api/admin/payments');
  return response.data;
};

export const runAdminPaymentMaintenance = async (): Promise<AdminPaymentMaintenanceResult> => {
  const response = await apiClient.post<AdminPaymentMaintenanceResult>(
    '/api/admin/payments/maintenance/reconcile',
  );
  return response.data;
};

export const createWechatPayment = async (payload: WechatPaymentRequest): Promise<PaymentAttempt> => {
  const response = await apiClient.post<PaymentAttempt>('/api/me/payments/wechat', payload);
  return response.data;
};

export const fetchWechatPayment = async (paymentReference: ApiId): Promise<PaymentAttempt> => {
  const response = await apiClient.get<PaymentAttempt>(
    `/api/me/payments/${encodeURIComponent(String(paymentReference))}`,
  );
  return response.data;
};

export const cancelWechatPayment = async (paymentReference: ApiId): Promise<PaymentAttempt> => {
  const response = await apiClient.post<PaymentAttempt>(
    `/api/me/payments/${encodeURIComponent(String(paymentReference))}/cancel`,
  );
  return response.data;
};

export const completeDemoWechatPayment = async (paymentReference: ApiId): Promise<PaymentAttempt> => {
  const response = await apiClient.post<PaymentAttempt>(
    `/api/me/payments/${encodeURIComponent(String(paymentReference))}/demo-complete`,
  );
  return response.data;
};
