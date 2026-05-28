import apiClient from './client';

const ORDER_CACHE_KEY = 'online-stone-orders-by-user';

const canUseStorage = () => typeof window !== 'undefined' && window.localStorage;

const readOrderCache = () => {
  if (!canUseStorage()) return {};
  try {
    return JSON.parse(window.localStorage.getItem(ORDER_CACHE_KEY) || '{}');
  } catch (error) {
    window.localStorage.removeItem(ORDER_CACHE_KEY);
    return {};
  }
};

const writeOrderCache = (cache) => {
  if (!canUseStorage()) return;
  window.localStorage.setItem(ORDER_CACHE_KEY, JSON.stringify(cache));
};

export const getCachedOrdersByUser = (userId) => {
  const cache = readOrderCache();
  return cache[String(userId)] || [];
};

export const cacheOrderForUser = (userId, order) => {
  if (!userId || !order) return order;
  const cache = readOrderCache();
  const key = String(userId);
  const existingOrders = cache[key] || [];
  const orderId = String(order.id ?? order.orderId ?? '');
  const nextOrders = [
    order,
    ...existingOrders.filter((item) => String(item.id ?? item.orderId ?? '') !== orderId),
  ].slice(0, 30);
  cache[key] = nextOrders;
  writeOrderCache(cache);
  return order;
};

const mergeOrders = (primaryOrders = [], cachedOrders = []) => {
  const byId = new Map();
  [...cachedOrders, ...primaryOrders].forEach((order) => {
    const key = String(order?.id ?? order?.orderId ?? order?.orderDate ?? Math.random());
    const existing = byId.get(key);
    if (!existing) {
      byId.set(key, order);
      return;
    }

    byId.set(key, {
      ...existing,
      ...order,
      items: (order.items && order.items.length > 0) ? order.items : existing.items,
    });
  });
  return Array.from(byId.values());
};

export const fetchOrders = async () => {
  const response = await apiClient.get('/api/orders');
  return response.data;
};

export const updateOrderStatus = async (orderId, status) => {
  const response = await apiClient.put(`/api/orders/${orderId}/status`, { status });
  return response.data;
};

export const updateOrderItemStatus = async (orderDetailId, status) => {
  const response = await apiClient.put(`/api/order-items/${orderDetailId}/status`, { status });
  return response.data;
};

export const fetchOrdersByUser = async (userId) => {
  const cachedOrders = getCachedOrdersByUser(userId);
  try {
    const response = await apiClient.get(`/api/users/${userId}/orders`);
    return mergeOrders(response.data || [], cachedOrders);
  } catch (error) {
    console.warn('Order API unavailable; using locally cached user orders.', error);
    return cachedOrders;
  }
};

export const checkoutCart = async (userId, payload) => {
  const response = await apiClient.post(`/api/users/${userId}/orders/checkout`, payload);
  return cacheOrderForUser(userId, response.data);
};
