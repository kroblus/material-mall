import apiClient from './client';
import type { ApiId } from './commerce';
import { asArray } from './commerce';
import type { UserActivityProduct } from './engagement';

export const fetchFavorites = async (_userId?: ApiId): Promise<UserActivityProduct[]> => {
  const response = await apiClient.get<UserActivityProduct[]>('/api/me/favorites');
  return asArray<UserActivityProduct>(response.data);
};

export const addFavorite = async (
  _userId: ApiId | undefined,
  productId: ApiId,
): Promise<UserActivityProduct> => {
  const response = await apiClient.post<UserActivityProduct>(
    `/api/me/favorites/${encodeURIComponent(String(productId))}`,
  );
  return response.data;
};

export const removeFavorite = async (_userId: ApiId | undefined, productId: ApiId): Promise<void> => {
  await apiClient.delete(`/api/me/favorites/${encodeURIComponent(String(productId))}`);
};

export const fetchHistory = async (_userId?: ApiId): Promise<UserActivityProduct[]> => {
  const response = await apiClient.get<UserActivityProduct[]>('/api/me/history');
  return asArray<UserActivityProduct>(response.data);
};

export const recordHistory = async (
  _userId: ApiId | undefined,
  productId: ApiId,
): Promise<UserActivityProduct> => {
  const response = await apiClient.post<UserActivityProduct>(
    `/api/me/history/${encodeURIComponent(String(productId))}`,
  );
  return response.data;
};

export const removeHistory = async (_userId: ApiId | undefined, productId: ApiId): Promise<void> => {
  await apiClient.delete(`/api/me/history/${encodeURIComponent(String(productId))}`);
};

export const clearHistory = async (_userId?: ApiId): Promise<void> => {
  await apiClient.delete('/api/me/history');
};
