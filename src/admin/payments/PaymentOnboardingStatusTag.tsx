import { Tag, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import type { PaymentOnboardingStatus } from '../../api/catalog';

interface PaymentOnboardingStatusMeta {
  color: string;
  fallback: string;
}

interface PaymentOnboardingStatusTagProps {
  status?: PaymentOnboardingStatus | null;
}

const STATUS_META: Record<string, PaymentOnboardingStatusMeta> = {
  NOT_STARTED: { color: 'default', fallback: 'Not started' },
  PENDING: { color: 'gold', fallback: 'Pending review' },
  COMPLETED: { color: 'green', fallback: 'Completed' },
  REJECTED: { color: 'red', fallback: 'Rejected' },
};

export const normalizePaymentOnboardingStatus = (status?: PaymentOnboardingStatus | null): string => (
  (status || 'NOT_STARTED').trim().toUpperCase()
);

export const isMerchantCheckoutEnabled = (
  status?: PaymentOnboardingStatus | null,
  wechatSubMerchantId?: string | null,
): boolean => (
  normalizePaymentOnboardingStatus(status) === 'COMPLETED'
  && Boolean(wechatSubMerchantId?.trim())
);

const humanizeStatus = (status: string): string => (
  status
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
);

export default function PaymentOnboardingStatusTag({
  status,
}: PaymentOnboardingStatusTagProps) {
  const { t } = useTranslation();
  const normalizedStatus = normalizePaymentOnboardingStatus(status);
  const meta = STATUS_META[normalizedStatus] || { color: 'default', fallback: humanizeStatus(normalizedStatus) };
  const label = t(`manager.paymentOnboarding.statuses.${normalizedStatus}.label`, meta.fallback);
  const description = t(`manager.paymentOnboarding.statuses.${normalizedStatus}.description`, '');
  const tag = <Tag color={meta.color}>{label}</Tag>;

  return description ? <Tooltip title={description}>{tag}</Tooltip> : tag;
}
