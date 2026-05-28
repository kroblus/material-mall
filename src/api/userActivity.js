import apiClient from './client';

export const fetchFavorites = async (userId) => {
  const response = await apiClient.get(`/api/users/${userId}/favorites`);
  return response.data || [];
};

export const addFavorite = async (userId, productId) => {
  const response = await apiClient.post(`/api/users/${userId}/favorites/${productId}`);
  return response.data;
};

export const removeFavorite = async (userId, productId) => {
  await apiClient.delete(`/api/users/${userId}/favorites/${productId}`);
};

export const fetchHistory = async (userId) => {
  const response = await apiClient.get(`/api/users/${userId}/history`);
  return response.data || [];
};

export const recordHistory = async (userId, productId) => {
  const response = await apiClient.post(`/api/users/${userId}/history/${productId}`);
  return response.data;
};

export const removeHistory = async (userId, productId) => {
  await apiClient.delete(`/api/users/${userId}/history/${productId}`);
};

export const clearHistory = async (userId) => {
  await apiClient.delete(`/api/users/${userId}/history`);
};
