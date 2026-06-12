import { describe, expect, it } from 'vitest';
import { mapAuthResponseToSession } from './auth';

describe('mapAuthResponseToSession', () => {
  it('merges role metadata into the session user and drops password fields', () => {
    const session = mapAuthResponseToSession({
      role: 'merchant',
      user: {
        userId: 7,
        firstName: 'Mina',
        email: 'merchant@example.com',
        password: '$2a$10$hash',
      },
      merchantId: 12,
      shopName: 'Stone Studio',
      shopStatus: 'Approved',
      reviewNote: 'Ready',
      deliveryPersonId: null,
    });

    expect(session.role).toBe('merchant');
    expect(session.user).toMatchObject({
      userId: 7,
      firstName: 'Mina',
      email: 'merchant@example.com',
      merchantId: 12,
      shopName: 'Stone Studio',
      shopStatus: 'Approved',
      reviewNote: 'Ready',
      deliveryPersonId: null,
    });
    expect('password' in session.user).toBe(false);
  });

  it('falls back to an anonymous role when the payload is missing or unexpected', () => {
    expect(mapAuthResponseToSession().role).toBe('');
    expect(mapAuthResponseToSession({ role: 'operator' }).role).toBe('');
  });
});
