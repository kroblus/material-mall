import apiClient from './client';
import type { ApiId } from './commerce';
import { asArray } from './commerce';
import type { Notification } from './engagement';

export const fetchNotifications = async (): Promise<Notification[]> => {
  const response = await apiClient.get<Notification[]>('/api/me/notifications');
  return asArray<Notification>(response.data);
};

export const markNotificationRead = async (notificationId: ApiId): Promise<Notification> => {
  const response = await apiClient.patch<Notification>(
    `/api/me/notifications/${encodeURIComponent(String(notificationId))}/read`,
  );
  return response.data;
};

export const archiveNotification = async (notificationId: ApiId): Promise<Notification> => {
  const response = await apiClient.patch<Notification>(
    `/api/me/notifications/${encodeURIComponent(String(notificationId))}/archive`,
  );
  return response.data;
};
