import { describe, expect, it } from 'vitest';
import {
  assertProductDetail,
  assertProductList,
  mapProductViewToPayload,
  normalizeCheckoutQuote,
  toRequestParams,
} from './catalog';

describe('catalog API helpers', () => {
  it('builds product query params without empty values', () => {
    expect(toRequestParams({
      status: 'Approved',
      merchantId: 8,
      userId: '',
      ignored: null,
      featured: false,
    })).toEqual({
      status: 'Approved',
      merchantId: '8',
      featured: 'false',
    });
  });

  it('guards product list and detail payload shapes', () => {
    const products = [{ id: 1, name: 'Quartz' }];

    expect(assertProductList(products)).toBe(products);
    expect(() => assertProductList({ items: products })).toThrow('Product API returned a non-list payload.');
    expect(assertProductDetail(products[0])).toEqual(products[0]);
    expect(() => assertProductDetail([])).toThrow('Product detail API returned an invalid payload.');
  });

  it('maps product views to the backend ProductDTO shape', () => {
    expect(mapProductViewToPayload({
      id: 12,
      imageUrl: '/stone.jpg',
      name: 'Limestone',
      description: 'Cut stone',
      price: 25,
      stock: 3,
      sales: 9,
      status: 'Approved',
      categoryId: 4,
      merchantId: 7,
    }, {
      status: 'Pending',
      lowStockThreshold: 6,
      reviewNote: 'Needs another review',
    })).toEqual({
      productImageUrl: '/stone.jpg',
      productName: 'Limestone',
      description: 'Cut stone',
      price: '25',
      stockQuantity: 3,
      lowStockThreshold: 6,
      sales: 9,
      productStatus: 'Pending',
      submittedAt: null,
      reviewedAt: null,
      reviewNote: 'Needs another review',
      category: 4,
      merchant: 7,
    });
  });

  it('defaults checkout quote coupon collections', () => {
    expect(normalizeCheckoutQuote({ total: '80.00' })).toEqual({
      total: '80.00',
      appliedCoupons: [],
    });
  });
});
