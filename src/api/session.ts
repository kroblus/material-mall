export type UserRole = 'user' | 'merchant' | 'admin' | 'deliveryman';

export interface UserProfile {
  userId?: number;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  address?: string | null;
  phoneNumber?: string | null;
  createdAt?: string | null;
  emailVerified?: boolean | null;
  emailVerifiedAt?: string | null;
  password?: unknown;
  [key: string]: unknown;
}

export interface AuthResponsePayload {
  message?: string;
  role?: UserRole | string | null;
  user?: UserProfile | null;
  merchantId?: number | null;
  shopName?: string | null;
  shopStatus?: string | null;
  reviewNote?: string | null;
  deliveryPersonId?: number | null;
}

export interface SessionUser {
  userId?: number;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  address?: string | null;
  phoneNumber?: string | null;
  createdAt?: string | null;
  emailVerified?: boolean | null;
  emailVerifiedAt?: string | null;
  merchantId?: number | null;
  shopName?: string | null;
  shopStatus?: string | null;
  reviewNote?: string | null;
  deliveryPersonId?: number | null;
  [key: string]: unknown;
}

export interface UserSession {
  role: UserRole | '';
  user: SessionUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  address: string;
  phoneNumber: string;
}

export interface RegisterPayload {
  user: RegisterUserPayload;
  role: 'user' | 'merchant';
  shopName?: string;
  shopPhone?: string;
  shopDescription?: string;
}

export interface DeliveryInvitationAcceptPayload {
  password: string;
  phoneNumber?: string;
  address?: string;
}

export interface DeliveryInvitationRequestPayload {
  email: string;
  firstName?: string;
  lastName?: string;
}
