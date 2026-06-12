import { describe, expect, it } from 'vitest';
import { formatCurrency } from './formatCurrency';

describe('formatCurrency', () => {
  it('always formats values as CNY without applying a fixed exchange rate', () => {
    const formatted = formatCurrency(12.5, 'zh-CN');
    expect(formatted).toContain('12.50');
    expect(formatted).not.toContain('$');
  });
});
