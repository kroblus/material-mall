import apiClient from './client';
import type { ApiId, CartView } from './commerce';
import { normalizeCartView } from './commerce';

export const fetchCart = async (_userId?: ApiId): Promise<CartView> => {
  const response = await apiClient.get<CartView>('/api/me/cart');
  return normalizeCartView(response.data);
};

export const addCartItem = async (
  _userId: ApiId | undefined,
  productId: ApiId,
  quantity = 1,
): Promise<CartView> => {
  const response = await apiClient.post<CartView>('/api/me/cart/items', { productId, quantity });
  return normalizeCartView(response.data);
};

export const updateCartItem = async (
  _userId: ApiId | undefined,
  cartItemId: ApiId,
  quantity: number,
): Promise<CartView> => {
  const response = await apiClient.put<CartView>(`/api/me/cart/items/${encodeURIComponent(String(cartItemId))}`, {
    quantity,
  });
  return normalizeCartView(response.data);
};

export const removeCartItem = async (
  _userId: ApiId | undefined,
  cartItemId: ApiId,
): Promise<CartView> => {
  const response = await apiClient.delete<CartView>(`/api/me/cart/items/${encodeURIComponent(String(cartItemId))}`);
  return normalizeCartView(response.data);
};

export const clearCart = async (): Promise<CartView> => {
  const response = await apiClient.delete<CartView>('/api/me/cart/items');
  return normalizeCartView(response.data);
};
