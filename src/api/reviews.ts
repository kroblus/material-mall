import apiClient from './client';
import type { ApiId } from './commerce';
import { asArray } from './commerce';
import type { ProductReview, ProductReviewPayload, ReviewEligibility, ReviewQuery } from './engagement';
import { loginRequiredReviewEligibility, normalizeReviewEligibility, toCleanParams } from './engagement';

export const fetchProductReviews = async (productId: ApiId): Promise<ProductReview[]> => {
  const response = await apiClient.get<ProductReview[]>(
    `/api/products/${encodeURIComponent(String(productId))}/reviews`,
  );
  return asArray<ProductReview>(response.data);
};

export const fetchReviewEligibility = async (
  productId: ApiId,
  userId?: ApiId,
): Promise<ReviewEligibility> => {
  if (!userId) return loginRequiredReviewEligibility();
  const response = await apiClient.get<ReviewEligibility>(
    `/api/products/${encodeURIComponent(String(productId))}/reviews/eligibility`,
  );
  return normalizeReviewEligibility(response.data);
};

export const createProductReview = async (
  productId: ApiId,
  payload: ProductReviewPayload,
): Promise<number> => {
  const response = await apiClient.post<number>(
    `/api/products/${encodeURIComponent(String(productId))}/reviews`,
    payload,
  );
  return response.data;
};

export const fetchReviews = async (params: ReviewQuery = {}): Promise<ProductReview[]> => {
  const response = await apiClient.get<ProductReview[]>('/api/product-reviews', {
    params: toCleanParams(params),
  });
  return asArray<ProductReview>(response.data);
};

export const deleteReview = async (reviewId: ApiId): Promise<void> => {
  await apiClient.delete(`/api/product-reviews/${encodeURIComponent(String(reviewId))}`);
};
