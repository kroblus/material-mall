import apiClient from './client';
import type { ApiId, CheckoutOrderPayload, OrderStatus, OrderView } from './commerce';
import { asArray, normalizeOrderView } from './commerce';

export const fetchOrders = async (): Promise<OrderView[]> => {
  const response = await apiClient.get<OrderView[]>('/api/orders');
  return asArray<OrderView>(response.data).map(normalizeOrderView);
};

export const updateOrderStatus = async (
  orderId: ApiId,
  status: OrderStatus,
): Promise<OrderView> => {
  const response = await apiClient.put<OrderView>(`/api/orders/${encodeURIComponent(String(orderId))}/status`, {
    status,
  });
  return normalizeOrderView(response.data);
};

export const updateOrderItemStatus = async (
  orderDetailId: ApiId,
  status: OrderStatus,
): Promise<unknown> => {
  const response = await apiClient.put(`/api/order-items/${encodeURIComponent(String(orderDetailId))}/status`, {
    status,
  });
  return response.data;
};

export const fetchOrdersByUser = async (_userId?: ApiId): Promise<OrderView[]> => {
  const response = await apiClient.get<OrderView[]>('/api/me/orders');
  return asArray<OrderView>(response.data).map(normalizeOrderView);
};

export const checkoutCart = async (
  _userId: ApiId | undefined,
  payload: CheckoutOrderPayload,
): Promise<OrderView> => {
  const response = await apiClient.post<OrderView>('/api/me/orders/checkout', payload);
  return normalizeOrderView(response.data);
};
