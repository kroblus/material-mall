import { describe, expect, it } from 'vitest';
import {
  getPaymentAuditColor,
  getPaymentAuditSeverity,
  humanizeAuditEvent,
  normalizeAuditEventType,
} from './PaymentAuditPresentation';

describe('payment audit presentation helpers', () => {
  it('normalizes and humanizes backend event keys', () => {
    expect(normalizeAuditEventType(' payment_remote_maintenance_failed ')).toBe('PAYMENT_REMOTE_MAINTENANCE_FAILED');
    expect(humanizeAuditEvent('MERCHANT_GROUP_REFUND_RETRY_QUEUED')).toBe('Merchant Group Refund Retry Queued');
    expect(humanizeAuditEvent(null)).toBe('');
  });

  it('classifies failure and manual review audit events as errors', () => {
    expect(getPaymentAuditSeverity('PAYMENT_REMOTE_MAINTENANCE_FAILED')).toBe('error');
    expect(getPaymentAuditSeverity('PLATFORM_SUBSIDY_MANUAL_REVIEW')).toBe('error');
    expect(getPaymentAuditColor('WECHAT_PAYMENT_NOTIFICATION_PROCESSING_FAILED')).toBe('red');
  });

  it('classifies success and retry audit events consistently', () => {
    expect(getPaymentAuditSeverity('PAYMENT_ATTEMPT_PAID')).toBe('success');
    expect(getPaymentAuditColor('WECHAT_PAYMENT_NOTIFICATION_PROCESSED')).toBe('green');
    expect(getPaymentAuditSeverity('PROFIT_SHARING_RETRY_QUEUED')).toBe('warning');
    expect(getPaymentAuditColor('MERCHANT_GROUP_REFUND_RETRY_QUEUED')).toBe('orange');
    expect(getPaymentAuditSeverity('WECHAT_PAYMENT_NOTIFICATION_REFERENCE_CONFLICT_IGNORED')).toBe('warning');
  });
});
