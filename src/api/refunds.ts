import apiClient from './client';
import type { ApiId } from './commerce';
import { asArray } from './commerce';
import type { AdminPayoutMaintenanceResult, MerchantRefund } from './engagement';

export const fetchAdminRefunds = async (): Promise<MerchantRefund[]> => {
  const response = await apiClient.get<MerchantRefund[]>('/api/admin/refunds');
  return asArray<MerchantRefund>(response.data);
};

export const createMerchantGroupRefund = async (
  merchantOrderGroupId: ApiId,
  reason?: string,
): Promise<MerchantRefund> => {
  const response = await apiClient.post<MerchantRefund>(
    `/api/admin/refunds/merchant-groups/${encodeURIComponent(String(merchantOrderGroupId))}`,
    { reason },
  );
  return response.data;
};

export const retryAdminRefund = async (merchantRefundRecordId: ApiId): Promise<MerchantRefund> => {
  const response = await apiClient.post<MerchantRefund>(
    `/api/admin/refunds/${encodeURIComponent(String(merchantRefundRecordId))}/retry`,
  );
  return response.data;
};

export const runAdminPayoutMaintenance = async (): Promise<AdminPayoutMaintenanceResult> => {
  const response = await apiClient.post<AdminPayoutMaintenanceResult>(
    '/api/admin/refunds/maintenance/reconcile',
  );
  return response.data;
};
