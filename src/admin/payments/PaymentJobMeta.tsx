import { Space, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import PaymentStatusTag from './PaymentStatusTag';

const { Text } = Typography;

export interface PaymentJobAttemptItem {
  label: string;
  attempts?: number | null;
}

interface OptionalPaymentStatusProps {
  status?: string | null;
  fallbackStatus?: string;
  notRequired?: boolean;
}

interface PaymentJobAttemptsProps {
  items: PaymentJobAttemptItem[];
}

interface PaymentJobIssuesProps {
  messages: Array<string | null | undefined>;
}

export function OptionalPaymentStatus({
  status,
  fallbackStatus,
  notRequired = false,
}: OptionalPaymentStatusProps) {
  const { t } = useTranslation();

  if (!status && !fallbackStatus) {
    return (
      <Text type="secondary">
        {notRequired ? t('manager.paymentJobs.notRequired', 'Not required') : '-'}
      </Text>
    );
  }

  return <PaymentStatusTag status={status} fallbackStatus={fallbackStatus} />;
}

export function PaymentJobAttempts({ items }: PaymentJobAttemptsProps) {
  const { t } = useTranslation();
  const visibleItems = items.filter((item) => item.attempts !== undefined && item.attempts !== null);

  if (visibleItems.length === 0) {
    return <Text type="secondary">-</Text>;
  }

  return (
    <Space direction="vertical" size={0}>
      {visibleItems.map((item) => {
        const attempts = item.attempts ?? 0;
        return (
          <Text key={item.label}>
            {t('manager.paymentJobs.attempts', {
              label: item.label,
              count: attempts,
              defaultValue: '{{label}}: {{count}} attempts',
            })}
          </Text>
        );
      })}
    </Space>
  );
}

export function PaymentJobIssues({ messages }: PaymentJobIssuesProps) {
  const { t } = useTranslation();
  const visibleMessages = messages.filter((message): message is string => Boolean(message?.trim()));

  if (visibleMessages.length === 0) {
    return <Text type="secondary">{t('manager.paymentJobs.noIssue', 'No issue')}</Text>;
  }

  return (
    <Space direction="vertical" size={0}>
      {visibleMessages.map((message) => (
        <Text key={message} type="danger">{message}</Text>
      ))}
    </Space>
  );
}
