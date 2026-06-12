import apiClient from './client';
import type { ApiId } from './commerce';
import { asArray } from './commerce';
import type { MerchantSettlement } from './engagement';

export type SettlementJobType = 'profit-sharing' | 'platform-subsidy';

export const fetchMerchantSettlements = async (): Promise<MerchantSettlement[]> => {
  const response = await apiClient.get<MerchantSettlement[]>('/api/merchant/settlements');
  return asArray<MerchantSettlement>(response.data);
};

export const fetchAdminSettlements = async (): Promise<MerchantSettlement[]> => {
  const response = await apiClient.get<MerchantSettlement[]>('/api/admin/settlements');
  return asArray<MerchantSettlement>(response.data);
};

export const retryAdminSettlementJob = async (
  merchantOrderGroupId: ApiId,
  jobType: SettlementJobType,
): Promise<MerchantSettlement> => {
  const response = await apiClient.post<MerchantSettlement>(
    `/api/admin/settlements/${encodeURIComponent(String(merchantOrderGroupId))}/jobs/${jobType}/retry`,
  );
  return response.data;
};
