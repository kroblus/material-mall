import apiClient from './client';
import type { ApiId } from './commerce';
import type { ProductPayload, ProductQuery, ProductView } from './catalog';
import {
  assertProductDetail,
  assertProductList,
  mapProductViewToPayload as mapProductViewToPayloadImpl,
  toRequestParams,
} from './catalog';

export const fetchProducts = async (params: ProductQuery = {}): Promise<ProductView[]> => {
  const response = await apiClient.get<ProductView[]>('/api/products', { params: toRequestParams(params) });
  return assertProductList(response.data);
};

export const fetchProductById = async (id: ApiId): Promise<ProductView> => {
  const response = await apiClient.get<ProductView>(`/api/products/${encodeURIComponent(String(id))}`);
  return assertProductDetail(response.data);
};

export const createProduct = async (payload: ProductPayload): Promise<number> => {
  const response = await apiClient.post<number>('/api/products', payload);
  return response.data;
};

export const updateProduct = async (id: ApiId, payload: ProductPayload): Promise<number> => {
  const response = await apiClient.put<number>(`/api/products/${encodeURIComponent(String(id))}`, payload);
  return response.data;
};

export const deleteProduct = async (id: ApiId): Promise<void> => {
  await apiClient.delete(`/api/products/${encodeURIComponent(String(id))}`);
};

export const mapProductViewToPayload = mapProductViewToPayloadImpl;
