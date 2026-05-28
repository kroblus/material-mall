import apiClient from './client';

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

export const fetchProductReviews = async (productId) => {
  const response = await apiClient.get(`/api/products/${productId}/reviews`);
  return response.data || [];
};

export const fetchReviewEligibility = async (productId, userId) => {
  if (!userId) return { eligible: false, reason: 'loginRequired' };
  const response = await apiClient.get(`/api/products/${productId}/reviews/eligibility${buildQuery({ userId })}`);
  return response.data;
};

export const createProductReview = async (productId, payload) => {
  const response = await apiClient.post(`/api/products/${productId}/reviews`, payload);
  return response.data;
};

export const fetchReviews = async (params = {}) => {
  const response = await apiClient.get(`/api/product-reviews${buildQuery(params)}`);
  return response.data || [];
};

export const deleteReview = async (reviewId) => {
  await apiClient.delete(`/api/product-reviews/${reviewId}`);
};
