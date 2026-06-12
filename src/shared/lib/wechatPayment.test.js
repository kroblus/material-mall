import { describe, expect, it } from 'vitest';
import {
  formatWechatPaymentCountdown,
  getWechatPaymentRemainingSeconds,
  isPendingWechatPayment,
  isSafeWechatCheckoutUrl,
} from './wechatPayment';

describe('wechatPayment utilities', () => {
  it('recognizes pending statuses', () => {
    expect(isPendingWechatPayment('PENDING')).toBe(true);
    expect(isPendingWechatPayment('preparing')).toBe(true);
    expect(isPendingWechatPayment('PAID')).toBe(false);
  });

  it('formats a non-negative countdown', () => {
    expect(getWechatPaymentRemainingSeconds('2026-06-01T00:01:01Z', Date.parse('2026-06-01T00:00:00Z'))).toBe(61);
    expect(formatWechatPaymentCountdown(61)).toBe('01:01');
    expect(formatWechatPaymentCountdown(-1)).toBe('00:00');
  });

  it('accepts only browser-safe checkout URLs', () => {
    expect(isSafeWechatCheckoutUrl('https://pay.example.com/checkout')).toBe(true);
    expect(isSafeWechatCheckoutUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeWechatCheckoutUrl('not-a-url')).toBe(false);
  });
});
