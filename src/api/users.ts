import apiClient from './client';
import { asArray, type ApiId } from './commerce';
import type { SessionUser, UserProfile } from './session';

export type UserProfileField = 'name' | 'phone' | 'email' | 'password' | 'address';

export interface UserProfileUpdatePayload {
  field: UserProfileField;
  value: string;
}

export interface AdminAssignment {
  adminId?: number;
  user?: number;
  [key: string]: unknown;
}

export interface UserAdminUpdatePayload {
  userId?: number;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  address?: string | null;
  phoneNumber?: string | null;
  createdAt?: string | null;
}

export const fetchUsers = async (): Promise<UserProfile[]> => {
  const response = await apiClient.get<UserProfile[]>('/api/users');
  return asArray<UserProfile>(response.data);
};

export const fetchAdmins = async (): Promise<AdminAssignment[]> => {
  const response = await apiClient.get<AdminAssignment[]>('/api/admins');
  return asArray<AdminAssignment>(response.data);
};

export const updateUser = async (
  userId: ApiId,
  payload: UserAdminUpdatePayload,
): Promise<number> => {
  const response = await apiClient.put<number>(
    `/api/users/${encodeURIComponent(String(userId))}`,
    payload,
  );
  return response.data;
};

export const deleteUser = async (userId: ApiId): Promise<void> => {
  await apiClient.delete(`/api/users/${encodeURIComponent(String(userId))}`);
};

export const updateUserProfileField = async (
  userId: ApiId,
  payload: UserProfileUpdatePayload,
): Promise<SessionUser> => {
  const response = await apiClient.patch<SessionUser>(
    `/api/users/${encodeURIComponent(String(userId))}/profile`,
    payload,
  );
  const { password: _password, ...safeUser } = response.data || {};
  return safeUser;
};
