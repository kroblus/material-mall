import { describe, expect, it } from 'vitest';
import {
  getPaymentStatusMeta,
  getPaymentWorkflowStage,
  isActivePaymentStatus,
  isManualPaymentStatus,
  isTerminalPaymentStatus,
  normalizePaymentStatus,
} from './PaymentStatusTag';

describe('payment status presentation helpers', () => {
  it('normalizes backend status values before presentation', () => {
    expect(normalizePaymentStatus(' pending_refund ')).toBe('PENDING_REFUND');
    expect(normalizePaymentStatus(null, 'pending')).toBe('PENDING');
  });

  it('keeps payment, refund, sharing, and subsidy status tones consistent', () => {
    expect(getPaymentStatusMeta('PREPARING')).toMatchObject({ color: 'purple', tone: 'processing' });
    expect(getPaymentStatusMeta('PENDING_SUBSIDY')).toMatchObject({ color: 'cyan', tone: 'pending' });
    expect(getPaymentStatusMeta('REFUNDED')).toMatchObject({ color: 'green', tone: 'success', terminal: true });
    expect(getPaymentStatusMeta('unexpected_state')).toMatchObject({
      color: 'default',
      fallback: 'Unexpected State',
      tone: 'neutral',
    });
  });

  it('separates active automation from terminal and manual-review states', () => {
    expect(isActivePaymentStatus('PENDING_SHARING_RETURN')).toBe(true);
    expect(isActivePaymentStatus('MANUAL_REVIEW')).toBe(false);
    expect(isActivePaymentStatus('CANCELLED')).toBe(false);
    expect(isManualPaymentStatus('FAILED')).toBe(true);
    expect(isManualPaymentStatus('SHARING_FAILED')).toBe(true);
    expect(isTerminalPaymentStatus('PAID')).toBe(true);
    expect(isTerminalPaymentStatus('CANCELLED')).toBe(true);
  });

  it('summarizes multi-step payment workflows with manual review taking priority', () => {
    expect(getPaymentWorkflowStage([
      { label: 'Sharing', status: 'PROCESSING' },
      { label: 'Subsidy', status: 'MANUAL_REVIEW' },
    ])).toBe('manual-review');

    expect(getPaymentWorkflowStage([
      { label: 'Sharing', status: 'PENDING_SHARING' },
      { label: 'Subsidy', status: 'SUCCESS', required: false },
    ])).toBe('active');

    expect(getPaymentWorkflowStage([
      { label: 'Payment', status: 'PAID' },
      { label: 'Optional subsidy', status: 'PENDING', required: false },
    ])).toBe('complete');

    expect(getPaymentWorkflowStage([
      { label: 'Optional provider', required: false },
    ])).toBe('idle');
  });
});
