import apiClient from './client';
import type {
  ApiId,
  DeliveryLocationRequest,
  DeliveryPackage,
  DeliveryPackageQuery,
  DeliveryPerson,
  DeliveryStatus,
  DeliveryTracking,
  DeliveryTrackingMode,
} from './commerce';
import { asArray, normalizeDeliveryPackage, normalizeDeliveryTracking } from './commerce';

export const fetchDeliveryPeople = async (): Promise<DeliveryPerson[]> => {
  const response = await apiClient.get<DeliveryPerson[]>('/api/delivery-people');
  return asArray<DeliveryPerson>(response.data);
};

export const fetchDeliveryPersonByUser = async (userId: ApiId): Promise<DeliveryPerson> => {
  const response = await apiClient.get<DeliveryPerson>(
    `/api/delivery-people/user/${encodeURIComponent(String(userId))}`,
  );
  return response.data;
};

export const fetchDeliveryPackages = async (
  params: DeliveryPackageQuery = {},
): Promise<DeliveryPackage[]> => {
  const response = await apiClient.get<DeliveryPackage[]>('/api/delivery-packages', { params });
  return asArray<DeliveryPackage>(response.data).map(normalizeDeliveryPackage);
};

export const updateDeliveryPackageStatus = async (
  packageId: ApiId,
  status: DeliveryStatus,
  deliveryPersonId?: ApiId,
): Promise<DeliveryPackage> => {
  const response = await apiClient.put<DeliveryPackage>(
    `/api/delivery-packages/${encodeURIComponent(String(packageId))}/status`,
    { status, deliveryPersonId },
  );
  return normalizeDeliveryPackage(response.data);
};

export const retryDeliveryAssignment = async (packageId: ApiId): Promise<DeliveryPackage> => {
  const response = await apiClient.put<DeliveryPackage>(
    `/api/delivery-packages/${encodeURIComponent(String(packageId))}/assign/retry`,
  );
  return normalizeDeliveryPackage(response.data);
};

export const updateDeliveryTracking = async (
  deliveryPersonId: ApiId,
  enabled: boolean,
  mode: DeliveryTrackingMode,
): Promise<DeliveryPerson> => {
  const response = await apiClient.put<DeliveryPerson>(
    `/api/delivery-people/${encodeURIComponent(String(deliveryPersonId))}/tracking`,
    { enabled, mode },
  );
  return response.data;
};

export const reportDeliveryLocation = async (
  deliveryPersonId: ApiId,
  location: DeliveryLocationRequest,
): Promise<unknown> => {
  const response = await apiClient.post(
    `/api/delivery-people/${encodeURIComponent(String(deliveryPersonId))}/locations`,
    location,
  );
  return response.data;
};

export const fetchDeliveryPackageTracking = async (
  packageId?: ApiId | null,
): Promise<DeliveryTracking | null> => {
  if (packageId === undefined || packageId === null || packageId === '') return null;
  const response = await apiClient.get<DeliveryTracking>(
    `/api/delivery-packages/${encodeURIComponent(String(packageId))}/tracking`,
  );
  return normalizeDeliveryTracking(response.data);
};
