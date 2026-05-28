import apiClient from './client';

export const fetchCart = async (userId) => {
  const response = await apiClient.get(`/api/users/${userId}/cart`);
  return response.data;
};

export const addCartItem = async (userId, productId, quantity = 1) => {
  const response = await apiClient.post(`/api/users/${userId}/cart/items`, { productId, quantity });
  return response.data;
};

export const updateCartItem = async (userId, cartItemId, quantity) => {
  const response = await apiClient.put(`/api/users/${userId}/cart/items/${cartItemId}`, { quantity });
  return response.data;
};

export const removeCartItem = async (userId, cartItemId) => {
  const response = await apiClient.delete(`/api/users/${userId}/cart/items/${cartItemId}`);
  return response.data;
};

export const clearCart = async (userId) => {
  const response = await apiClient.delete(`/api/users/${userId}/cart/items`);
  return response.data;
};
