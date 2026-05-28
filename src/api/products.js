import apiClient from './client';
import { demoProducts } from '../data/demoProducts';

const buildQuery = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, value);
    }
  });
  const queryString = query.toString();
  return queryString ? `?${queryString}` : '';
};

export const fetchProducts = async (params = {}) => {
  try {
    const response = await apiClient.get(`/api/products${buildQuery(params)}`);
    if (!Array.isArray(response.data)) {
      throw new Error('Product API returned a non-list payload.');
    }
    return response.data;
  } catch (error) {
    console.warn('Product API unavailable; using preview demo products.', error);
    return demoProducts.filter((product) => {
      if (params.status && product.status !== params.status) return false;
      if (params.merchantId && String(product.merchantId) !== String(params.merchantId)) return false;
      return true;
    });
  }
};

export const fetchProductById = async (id) => {
  try {
    const response = await apiClient.get(`/api/products/${id}`);
    if (!response.data || typeof response.data !== 'object' || Array.isArray(response.data)) {
      throw new Error('Product detail API returned an invalid payload.');
    }
    return response.data;
  } catch (error) {
    console.warn('Product detail API unavailable; using preview demo product.', error);
    return demoProducts.find((product) => String(product.id) === String(id)) || demoProducts[0];
  }
};

export const createProduct = async (payload) => {
  const response = await apiClient.post('/api/products', payload);
  return response.data;
};

export const updateProduct = async (id, payload) => {
  const response = await apiClient.put(`/api/products/${id}`, payload);
  return response.data;
};

export const deleteProduct = async (id) => {
  await apiClient.delete(`/api/products/${id}`);
};

export const mapProductViewToPayload = (product, overrides = {}) => {
  const next = { ...product, ...overrides };

  return {
    productImageUrl: next.imageUrl || next.productImageUrl || '',
    productName: next.name || next.productName || '',
    description: next.description || '',
    price: String(next.price || 0),
    stockQuantity: Number(next.stock ?? next.stockQuantity ?? 0),
    sales: Number(next.sales ?? 0),
    productStatus: next.status || next.productStatus || 'Pending',
    submittedAt: next.submittedAt ?? null,
    reviewedAt: next.reviewedAt ?? null,
    reviewNote: next.reviewNote ?? null,
    category: Number(next.categoryId ?? next.category),
    merchant: next.merchantId ?? next.merchant ?? null,
  };
};
