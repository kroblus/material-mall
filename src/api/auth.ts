import apiClient, { resetCsrfToken } from './client';
import type {
  AuthResponsePayload,
  DeliveryInvitationAcceptPayload,
  DeliveryInvitationRequestPayload,
  LoginPayload,
  RegisterPayload,
  SessionUser,
  UserRole,
  UserSession,
} from './session';

const knownRoles = new Set<UserRole>(['user', 'merchant', 'admin', 'deliveryman']);

const normalizeRole = (role: AuthResponsePayload['role']): UserSession['role'] => (
  typeof role === 'string' && knownRoles.has(role as UserRole) ? role as UserRole : ''
);

const sanitizeSessionUser = (user: AuthResponsePayload['user']): SessionUser => {
  const { password: _password, ...safeUser } = user || {};
  return safeUser;
};

export const mapAuthResponseToSession = (payload: AuthResponsePayload = {}): UserSession => ({
  role: normalizeRole(payload.role),
  user: {
    ...sanitizeSessionUser(payload.user),
    merchantId: payload.merchantId,
    shopName: payload.shopName,
    shopStatus: payload.shopStatus,
    reviewNote: payload.reviewNote,
    deliveryPersonId: payload.deliveryPersonId,
  },
});

export const fetchSession = async (): Promise<UserSession> => {
  const response = await apiClient.get<AuthResponsePayload>('/api/auth/me');
  return mapAuthResponseToSession(response.data);
};

export const login = async (payload: LoginPayload): Promise<UserSession> => {
  const response = await apiClient.post<AuthResponsePayload>('/api/auth/login', payload);
  return mapAuthResponseToSession(response.data);
};

export const register = async (payload: RegisterPayload): Promise<UserSession> => {
  const response = await apiClient.post<AuthResponsePayload>('/api/auth/register', payload);
  return mapAuthResponseToSession(response.data);
};

export const logout = async (): Promise<void> => {
  await apiClient.post('/api/auth/logout');
  resetCsrfToken();
};

export const requestEmailVerification = async (): Promise<void> => {
  await apiClient.post('/api/auth/verify-email/request');
};

export const verifyEmail = async (token: string): Promise<void> => {
  await apiClient.post('/api/auth/verify-email', { token });
};

export const requestPasswordReset = async (email: string): Promise<void> => {
  await apiClient.post('/api/auth/password-reset/request', { email });
};

export const resetPassword = async (token: string, password: string): Promise<void> => {
  await apiClient.post('/api/auth/password-reset/confirm', { token, password });
};

export const acceptDeliveryInvitation = async (
  token: string,
  payload: DeliveryInvitationAcceptPayload,
): Promise<number> => {
  const response = await apiClient.post<number>('/api/auth/delivery-invitations/accept', { token, ...payload });
  return response.data;
};

export const inviteDeliveryPerson = async (
  payload: DeliveryInvitationRequestPayload,
): Promise<void> => {
  await apiClient.post('/api/admin/delivery-invitations', payload);
};
