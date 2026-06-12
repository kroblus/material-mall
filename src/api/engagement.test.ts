import { describe, expect, it } from 'vitest';
import {
  loginRequiredReviewEligibility,
  normalizeReviewEligibility,
  toCleanParams,
} from './engagement';

describe('engagement API helpers', () => {
  it('builds query params without nullish or empty values', () => {
    expect(toCleanParams({
      keyword: 'polished',
      productId: 12,
      userId: null,
      rating: '',
      includeArchived: false,
    })).toEqual({
      keyword: 'polished',
      productId: '12',
      includeArchived: 'false',
    });
  });

  it('uses a stable login-required review eligibility fallback', () => {
    expect(loginRequiredReviewEligibility()).toEqual({
      eligible: false,
      reason: 'loginRequired',
    });
  });

  it('normalizes partial review eligibility payloads', () => {
    expect(normalizeReviewEligibility({ eligible: true })).toEqual({
      eligible: true,
      reason: undefined,
    });
    expect(normalizeReviewEligibility(null)).toEqual({
      eligible: false,
      reason: undefined,
    });
  });
});
