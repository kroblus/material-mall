import { describe, expect, it } from 'vitest';
import {
  asArray,
  normalizeCartView,
  normalizeDeliveryTracking,
  normalizeOrderView,
} from './commerce';

describe('commerce API normalizers', () => {
  it('returns arrays only when the payload is an array', () => {
    const items = [{ id: 1 }];

    expect(asArray(items)).toBe(items);
    expect(asArray(null)).toEqual([]);
    expect(asArray({ items })).toEqual([]);
  });

  it('keeps cart metadata while defaulting missing items', () => {
    expect(normalizeCartView({ cartId: 12 }).items).toEqual([]);
    expect(normalizeCartView({ cartId: 12, items: [{ cartItemId: 5 }] })).toMatchObject({
      cartId: 12,
      items: [{ cartItemId: 5 }],
    });
  });

  it('normalizes nested order delivery collections', () => {
    const order = normalizeOrderView({
      id: 99,
      items: null as unknown as [],
      deliveries: [
        {
          deliveryPackageId: 7,
          items: null as unknown as [],
          events: [{ deliveryEventId: 3 }],
        },
      ],
    });

    expect(order.items).toEqual([]);
    expect(order.deliveries[0]).toMatchObject({
      deliveryPackageId: 7,
      items: [],
      events: [{ deliveryEventId: 3 }],
    });
  });

  it('normalizes delivery tracking locations and preserves empty tracking', () => {
    expect(normalizeDeliveryTracking(null)).toBeNull();
    expect(normalizeDeliveryTracking({ deliveryPackageId: 2 })).toMatchObject({
      deliveryPackageId: 2,
      locations: [],
    });
  });
});
