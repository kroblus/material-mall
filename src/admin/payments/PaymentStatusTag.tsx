import type { CSSProperties } from 'react';
import { Alert, Space, Tag, Tooltip, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

const { Text } = Typography;

export type PaymentStatusTone = 'pending' | 'processing' | 'success' | 'neutral' | 'warning' | 'danger';

interface PaymentStatusMeta {
  color: string;
  fallback: string;
  tone: PaymentStatusTone;
  terminal?: boolean;
  needsReview?: boolean;
}

interface PaymentStatusTagProps {
  status?: string | null;
  fallbackStatus?: string;
}

interface PaymentStatusLegendProps {
  statuses?: string[];
  style?: CSSProperties;
}

export type PaymentWorkflowStage = 'manual-review' | 'active' | 'complete' | 'idle';

export interface PaymentWorkflowItem {
  label: string;
  status?: string | null;
  fallbackStatus?: string;
  attempts?: number | null;
  detail?: string | null;
  lastError?: string | null;
  required?: boolean;
  retryable?: boolean;
}

interface PaymentWorkflowSummaryProps {
  items: PaymentWorkflowItem[];
}

const STATUS_META: Record<string, PaymentStatusMeta> = {
  PREPARING: { color: 'purple', fallback: 'Preparing', tone: 'processing' },
  PENDING: { color: 'gold', fallback: 'Pending', tone: 'pending' },
  PROCESSING: { color: 'blue', fallback: 'Processing', tone: 'processing' },
  PENDING_SHARING: { color: 'gold', fallback: 'Pending sharing', tone: 'pending' },
  PENDING_SHARING_RETURN: { color: 'orange', fallback: 'Returning commission', tone: 'processing' },
  PENDING_REFUND: { color: 'gold', fallback: 'Pending refund', tone: 'pending' },
  PENDING_SUBSIDY_RETURN: { color: 'cyan', fallback: 'Returning subsidy', tone: 'processing' },
  PENDING_SUBSIDY: { color: 'cyan', fallback: 'Pending subsidy', tone: 'pending' },
  REFUND_PROCESSING: { color: 'blue', fallback: 'Refund processing', tone: 'processing' },
  REFUND_REQUESTED: { color: 'orange', fallback: 'Refund requested', tone: 'warning' },
  REFUNDED: { color: 'green', fallback: 'Refunded', tone: 'success', terminal: true },
  SHARED: { color: 'green', fallback: 'Shared', tone: 'success', terminal: true },
  FINISHED: { color: 'green', fallback: 'Finished', tone: 'success', terminal: true },
  SUCCESS: { color: 'green', fallback: 'Success', tone: 'success', terminal: true },
  PAID: { color: 'green', fallback: 'Paid', tone: 'success', terminal: true },
  EXPIRED: { color: 'volcano', fallback: 'Expired', tone: 'warning', terminal: true },
  CANCELLED: { color: 'default', fallback: 'Cancelled', tone: 'neutral', terminal: true },
  CLOSED: { color: 'red', fallback: 'Closed', tone: 'danger', needsReview: true },
  FAILED: { color: 'red', fallback: 'Failed', tone: 'danger', needsReview: true },
  FAIL: { color: 'red', fallback: 'Failed', tone: 'danger', needsReview: true },
  MANUAL_REVIEW: { color: 'red', fallback: 'Manual review', tone: 'danger', needsReview: true },
  SHARING_FAILED: { color: 'red', fallback: 'Sharing failed', tone: 'danger', needsReview: true },
};

const DEFAULT_LEGEND_STATUSES = ['PENDING', 'PROCESSING', 'PAID', 'REFUNDED', 'MANUAL_REVIEW', 'CANCELLED'];

export const terminalRefundStatuses = new Set(['REFUNDED', 'MANUAL_REVIEW']);
export const manualPaymentStatuses = new Set(['MANUAL_REVIEW', 'SHARING_FAILED', 'CLOSED', 'FAILED', 'FAIL']);

const WORKFLOW_STAGE_META: Record<PaymentWorkflowStage, { color: string; fallback: string }> = {
  'manual-review': { color: 'red', fallback: 'Needs manual review' },
  active: { color: 'blue', fallback: 'Automation active' },
  complete: { color: 'green', fallback: 'Complete' },
  idle: { color: 'default', fallback: 'Not started' },
};

export const normalizePaymentStatus = (status?: string | null, fallbackStatus?: string): string => (
  (status || fallbackStatus || '').trim().toUpperCase()
);

export const isManualPaymentStatus = (status?: string | null): boolean => (
  manualPaymentStatuses.has(normalizePaymentStatus(status))
);

const humanizeStatus = (status: string): string => (
  status
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
);

export const getPaymentStatusMeta = (
  status?: string | null,
  fallbackStatus?: string,
): PaymentStatusMeta => {
  const normalizedStatus = normalizePaymentStatus(status, fallbackStatus);

  if (!normalizedStatus) {
    return { color: 'default', fallback: '-', tone: 'neutral', terminal: true };
  }

  return STATUS_META[normalizedStatus] || {
    color: 'default',
    fallback: humanizeStatus(normalizedStatus),
    tone: 'neutral',
  };
};

export const isTerminalPaymentStatus = (status?: string | null): boolean => (
  Boolean(getPaymentStatusMeta(status).terminal)
);

export const isActivePaymentStatus = (status?: string | null): boolean => {
  const meta = getPaymentStatusMeta(status);
  return !meta.terminal && !meta.needsReview;
};

const itemStatus = (item: PaymentWorkflowItem): string => (
  normalizePaymentStatus(item.status, item.fallbackStatus)
);

export const getPaymentWorkflowStage = (items: PaymentWorkflowItem[]): PaymentWorkflowStage => {
  const requiredItems = items.filter((item) => item.required !== false);

  if (requiredItems.some((item) => isManualPaymentStatus(itemStatus(item)))) {
    return 'manual-review';
  }

  if (requiredItems.some((item) => isActivePaymentStatus(itemStatus(item)))) {
    return 'active';
  }

  if (
    requiredItems.length > 0
    && requiredItems.every((item) => {
      const status = itemStatus(item);
      return Boolean(status) && isTerminalPaymentStatus(status);
    })
  ) {
    return 'complete';
  }

  return 'idle';
};

export default function PaymentStatusTag({
  status,
  fallbackStatus,
}: PaymentStatusTagProps) {
  const { t } = useTranslation();
  const normalizedStatus = normalizePaymentStatus(status, fallbackStatus);

  if (!normalizedStatus) {
    return <Tag color="default">-</Tag>;
  }

  const meta = getPaymentStatusMeta(normalizedStatus);
  const label = t(`manager.paymentStatuses.${normalizedStatus}.label`, meta.fallback);
  const description = t(`manager.paymentStatuses.${normalizedStatus}.description`, '');
  const tag = <Tag color={meta.color}>{label}</Tag>;

  return description ? <Tooltip title={description}>{tag}</Tooltip> : tag;
}

export function PaymentStatusLegend({
  statuses = DEFAULT_LEGEND_STATUSES,
  style,
}: PaymentStatusLegendProps) {
  const { t } = useTranslation();
  const normalizedStatuses = Array.from(new Set(statuses.map((status) => normalizePaymentStatus(status)).filter(Boolean)));

  return (
    <Alert
      showIcon
      type="info"
      message={t('manager.paymentStatusLegend.title', 'Payment status guide')}
      description={(
        <Space direction="vertical" size={6}>
          <Text type="secondary">
            {t(
              'manager.paymentStatusLegend.description',
              'Payment attempts, refunds, profit sharing, and subsidies use the same colors. Red statuses need operator review before retry.',
            )}
          </Text>
          <Space wrap size={[8, 8]} aria-label={t('manager.paymentStatusLegend.ariaLabel', 'Payment status examples')}>
            {normalizedStatuses.map((status) => (
              <PaymentStatusTag key={status} status={status} />
            ))}
          </Space>
        </Space>
      )}
      style={{ marginBottom: 16, ...style }}
    />
  );
}

export function PaymentWorkflowSummary({ items }: PaymentWorkflowSummaryProps) {
  const { t } = useTranslation();
  const stage = getPaymentWorkflowStage(items);
  const stageMeta = WORKFLOW_STAGE_META[stage];
  const visibleItems = items.filter((item) => (
    item.required !== false
    || Boolean(itemStatus(item))
    || item.attempts !== undefined
    || Boolean(item.detail)
    || Boolean(item.lastError)
  ));

  return (
    <Space direction="vertical" size={4}>
      <Tooltip title={t(`manager.paymentWorkflow.${stage}.description`, '')}>
        <Tag color={stageMeta.color}>
          {t(`manager.paymentWorkflow.${stage}.label`, stageMeta.fallback)}
        </Tag>
      </Tooltip>
      {visibleItems.map((item) => {
        const attempts = item.attempts ?? undefined;
        return (
          <Space key={item.label} direction="vertical" size={0}>
            <Space size={6} wrap>
              <Text type="secondary">{item.label}</Text>
              <PaymentStatusTag status={item.status} fallbackStatus={item.fallbackStatus} />
              {item.retryable ? (
                <Tag color="orange">{t('manager.paymentWorkflow.retryable', 'Retry available')}</Tag>
              ) : null}
            </Space>
            {attempts !== undefined ? (
              <Text type="secondary">
                {t('manager.paymentWorkflow.attempts', {
                  label: item.label,
                  count: attempts,
                  defaultValue: '{{label}}: {{count}} attempts',
                })}
              </Text>
            ) : null}
            {item.detail ? <Text type="secondary">{item.detail}</Text> : null}
            {item.lastError ? (
              <Text type="danger">
                {t('manager.paymentWorkflow.issue', {
                  label: item.label,
                  message: item.lastError,
                  defaultValue: '{{label}} issue: {{message}}',
                })}
              </Text>
            ) : null}
          </Space>
        );
      })}
    </Space>
  );
}
