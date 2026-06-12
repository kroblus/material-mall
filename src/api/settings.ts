import apiClient from './client';
import type { Money } from './commerce';
import type { CommissionRate } from './engagement';

export const fetchCommissionRate = async (): Promise<CommissionRate> => {
  const response = await apiClient.get<CommissionRate>('/api/admin/settings/commission-rate');
  return response.data;
};

export const updateCommissionRate = async (commissionRate: Money): Promise<CommissionRate> => {
  const response = await apiClient.put<CommissionRate>('/api/admin/settings/commission-rate', { commissionRate });
  return response.data;
};
