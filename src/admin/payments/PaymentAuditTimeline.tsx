import { Empty, Space, Timeline, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import type { PaymentAuditEvent } from '../../api/engagement';
import { getPaymentAuditColor, humanizeAuditEvent } from './PaymentAuditPresentation';

const { Text } = Typography;

interface PaymentAuditTimelineProps {
  events: PaymentAuditEvent[];
  emptyDescription: string;
}

const dateTime = (value: string | undefined | null, language: string) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString(language);
};

export default function PaymentAuditTimeline({
  events,
  emptyDescription,
}: PaymentAuditTimelineProps) {
  const { t, i18n } = useTranslation();

  if (events.length === 0) {
    return <Empty description={emptyDescription} />;
  }

  return (
    <Timeline
      items={events.map((event) => {
        const eventKey = event.eventType || 'UNKNOWN';
        const label = t(
          `manager.paymentAudit.events.${eventKey}`,
          humanizeAuditEvent(event.eventType) || eventKey,
        );
        return {
          key: event.auditEventId || `${event.entityReference}-${event.createdAt}-${event.eventType}`,
          color: getPaymentAuditColor(event.eventType),
          children: (
            <Space direction="vertical" size={2}>
              <Text strong>{label}</Text>
              <Text type="secondary">{dateTime(event.createdAt, i18n.language)}</Text>
              <Text>
                {t('manager.paymentAudit.entity', {
                  entityType: event.entityType || '-',
                  entityReference: event.entityReference || '-',
                })}
              </Text>
              {event.details ? <Text>{event.details}</Text> : null}
            </Space>
          ),
        };
      })}
    />
  );
}
