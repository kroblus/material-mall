import apiClient from './client';

export const fetchMerchants = async () => {
  const response = await apiClient.get('/api/merchants');
  return response.data || [];
};

export const fetchMerchantByUser = async (userId) => {
  const response = await apiClient.get(`/api/merchants/user/${userId}`);
  return response.data;
};

export const fetchMerchant = async (merchantId) => {
  const response = await apiClient.get(`/api/merchants/${merchantId}`);
  return response.data;
};

export const updateMerchant = async (merchantId, payload) => {
  const response = await apiClient.put(`/api/merchants/${merchantId}`, payload);
  return response.data;
};

export const updateMerchantStatus = async (merchantId, status, reviewNote = '') => {
  const response = await apiClient.put(`/api/merchants/${merchantId}/status`, { status, reviewNote });
  return response.data;
};
