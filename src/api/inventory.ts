import apiClient from './client';
import { asArray } from './commerce';
import type { ProductPayload } from './catalog';

export const fetchInventoryAlerts = async (): Promise<ProductPayload[]> => {
  const response = await apiClient.get<ProductPayload[]>('/api/merchant/inventory-alerts');
  return asArray<ProductPayload>(response.data);
};
