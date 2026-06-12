export type PaymentAuditSeverity = 'success' | 'warning' | 'error' | 'info';

const ERROR_TOKENS = ['FAILED', 'FAIL', 'MANUAL_REVIEW', 'CLOSED', 'EXPIRED', 'REJECTED'];
const WARNING_TOKENS = ['RETRY_QUEUED', 'PENDING', 'REFUND_REQUESTED', 'CONFLICT_IGNORED'];
const SUCCESS_TOKENS = ['PAID', 'PROCESSED', 'SUCCESS', 'FINISHED', 'SHARED', 'REFUNDED'];

export const normalizeAuditEventType = (eventType?: string | null): string => (
  (eventType || '').trim().toUpperCase()
);

export const humanizeAuditEvent = (eventType?: string | null): string => (
  normalizeAuditEventType(eventType)
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
);

export const getPaymentAuditSeverity = (eventType?: string | null): PaymentAuditSeverity => {
  const normalized = normalizeAuditEventType(eventType);
  if (ERROR_TOKENS.some((token) => normalized.includes(token))) {
    return 'error';
  }
  if (SUCCESS_TOKENS.some((token) => normalized.includes(token))) {
    return 'success';
  }
  if (WARNING_TOKENS.some((token) => normalized.includes(token))) {
    return 'warning';
  }
  return 'info';
};

export const getPaymentAuditColor = (eventType?: string | null): string => {
  switch (getPaymentAuditSeverity(eventType)) {
    case 'error':
      return 'red';
    case 'warning':
      return 'orange';
    case 'success':
      return 'green';
    default:
      return 'blue';
  }
};
