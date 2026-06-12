import { useCallback, useEffect, useMemo, useState } from 'react';
import { EyeOutlined, ReloadOutlined, SyncOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Row,
  Space,
  Spin,
  Statistic,
  Table,
  Typography,
  Modal,
  message,
} from 'antd';
import type { TableColumnsType } from 'antd';
import { useTranslation } from 'react-i18next';
import { fetchAdminPaymentAudits } from '../../api/paymentAudits';
import { fetchAdminPayments, runAdminPaymentMaintenance } from '../../api/payments';
import type { AdminPaymentAttempt, AdminPaymentMaintenanceResult, Money } from '../../api/commerce';
import type { PaymentAuditEvent } from '../../api/engagement';
import AdminSurface from '../../components/ui/AdminSurface';
import { formatCurrency } from '../../shared/lib/formatCurrency';
import { humanizeAuditEvent } from './PaymentAuditPresentation';
import PaymentAuditTimeline from './PaymentAuditTimeline';
import PaymentStatusTag, {
  PaymentStatusLegend,
  PaymentWorkflowSummary,
  normalizePaymentStatus,
} from './PaymentStatusTag';

const { Text } = Typography;

interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

const getErrorMessage = (error: unknown, fallback: string) => {
  const apiError = error as ApiError;
  return apiError.response?.data?.message || fallback;
};

const dateTime = (value: string | undefined | null, language: string) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString(language);
};

export default function AdminPayments() {
  const { t, i18n } = useTranslation();
  const [payments, setPayments] = useState<AdminPaymentAttempt[]>([]);
  const [loading, setLoading] = useState(false);
  const [maintenanceRunning, setMaintenanceRunning] = useState(false);
  const [maintenanceResult, setMaintenanceResult] = useState<AdminPaymentMaintenanceResult | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTitle, setAuditTitle] = useState('');
  const [auditEvents, setAuditEvents] = useState<PaymentAuditEvent[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      setPayments(await fetchAdminPayments());
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.payments.loadError')));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const stats = useMemo(() => ({
    pending: payments.filter((payment) => normalizePaymentStatus(payment.status) === 'PENDING').length,
    paid: payments.filter((payment) => normalizePaymentStatus(payment.status) === 'PAID').length,
    issues: payments.filter((payment) => Boolean(payment.latestAuditEventType)).length,
  }), [payments]);

  const money = (value: Money | undefined) => formatCurrency(Number(value || 0), i18n.language);

  const paymentWorkflowItems = (payment: AdminPaymentAttempt) => [{
    label: t('manager.payments.paymentAttempt', 'Payment attempt'),
    status: payment.status,
    detail: payment.latestAuditEventType
      ? t(
        `manager.paymentAudit.events.${payment.latestAuditEventType}`,
        humanizeAuditEvent(payment.latestAuditEventType),
      )
      : null,
    lastError: payment.latestAuditDetails,
  }];

  const openAudit = async (payment: AdminPaymentAttempt) => {
    if (!payment.paymentReference) {
      message.error(t('manager.payments.auditLoadError'));
      return;
    }
    setAuditTitle(t('manager.payments.auditTitle', { reference: payment.paymentReference }));
    setAuditEvents([]);
    setAuditOpen(true);
    setAuditLoading(true);
    try {
      setAuditEvents(await fetchAdminPaymentAudits(payment.paymentReference));
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.payments.auditLoadError')));
    } finally {
      setAuditLoading(false);
    }
  };

  const runMaintenance = async () => {
    setMaintenanceRunning(true);
    try {
      const result = await runAdminPaymentMaintenance();
      setMaintenanceResult(result);
      message.success(t('manager.payments.maintenanceSuccess'));
      await loadPayments();
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.payments.maintenanceError')));
    } finally {
      setMaintenanceRunning(false);
    }
  };

  const columns: TableColumnsType<AdminPaymentAttempt> = [
    {
      title: t('manager.payments.reference'),
      dataIndex: 'paymentReference',
      render: (value: AdminPaymentAttempt['paymentReference']) => (
        <Text copyable={{ text: value }}>{value}</Text>
      ),
    },
    {
      title: t('manager.payments.buyer'),
      dataIndex: 'userEmail',
      render: (value: AdminPaymentAttempt['userEmail']) => value || '-',
    },
    {
      title: t('manager.payments.order'),
      dataIndex: 'orderId',
      render: (value: AdminPaymentAttempt['orderId']) => (value ? `#${value}` : '-'),
    },
    {
      title: t('manager.payments.channel'),
      key: 'channel',
      render: (_, payment) => (
        <Space direction="vertical" size={0}>
          <Text>{payment.provider || '-'}</Text>
          <Text type="secondary">{payment.channel || '-'}</Text>
        </Space>
      ),
    },
    {
      title: t('manager.payments.status'),
      dataIndex: 'status',
      render: (status: AdminPaymentAttempt['status']) => <PaymentStatusTag status={status} />,
    },
    {
      title: t('manager.payments.amount'),
      dataIndex: 'amount',
      render: money,
    },
    {
      title: t('manager.payments.expiresAt'),
      dataIndex: 'expiresAt',
      render: (value: AdminPaymentAttempt['expiresAt']) => dateTime(value, i18n.language),
    },
    {
      title: t('manager.payments.paidAt'),
      dataIndex: 'paidAt',
      render: (value: AdminPaymentAttempt['paidAt']) => dateTime(value, i18n.language),
    },
    {
      title: t('manager.payments.workflow', 'Workflow'),
      key: 'workflow',
      render: (_, payment) => (
        <PaymentWorkflowSummary items={paymentWorkflowItems(payment)} />
      ),
    },
    {
      title: t('manager.payments.action'),
      key: 'action',
      render: (_, payment) => (
        <Button size="small" icon={<EyeOutlined />} onClick={() => openAudit(payment)}>
          {t('manager.payments.viewAudit')}
        </Button>
      ),
    },
  ];

  return (
    <AdminSurface
      eyebrow={t('manager.payments.eyebrow')}
      title={t('manager.payments.title')}
      subtitle={t('manager.payments.subtitle')}
      actions={(
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={loadPayments} disabled={maintenanceRunning}>
            {t('manager.payments.refresh')}
          </Button>
          <Button
            type="primary"
            icon={<SyncOutlined />}
            loading={maintenanceRunning}
            onClick={runMaintenance}
          >
            {t('manager.payments.runMaintenance')}
          </Button>
        </Space>
      )}
    >
      <Alert
        showIcon
        type="info"
        message={t('manager.payments.scopeTitle')}
        description={t('manager.payments.scopeDescription')}
        style={{ marginBottom: 16 }}
      />
      <PaymentStatusLegend statuses={['PREPARING', 'PENDING', 'PAID', 'EXPIRED', 'CANCELLED', 'FAILED']} />

      {maintenanceResult ? (
        <Alert
          showIcon
          type="success"
          message={t('manager.payments.maintenanceResultTitle')}
          description={t('manager.payments.maintenanceResultDescription', {
            notifications: maintenanceResult.notificationsProcessed,
            payments: maintenanceResult.paymentsReconciled,
          })}
          style={{ marginBottom: 16 }}
        />
      ) : null}

      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} md={8}>
          <Card><Statistic title={t('manager.payments.pending')} value={stats.pending} /></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card><Statistic title={t('manager.payments.paid')} value={stats.paid} /></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card><Statistic title={t('manager.payments.issues')} value={stats.issues} /></Card>
        </Col>
      </Row>

      <Table
        loading={loading}
        rowKey="paymentReference"
        dataSource={payments}
        columns={columns}
        scroll={{ x: 1400 }}
        locale={{ emptyText: <Empty description={t('manager.payments.empty')} /> }}
      />

      <Modal
        open={auditOpen}
        title={auditTitle}
        footer={null}
        onCancel={() => setAuditOpen(false)}
        width={720}
        destroyOnClose
      >
        {auditLoading ? (
          <Spin />
        ) : (
          <PaymentAuditTimeline events={auditEvents} emptyDescription={t('manager.refunds.auditEmpty')} />
        )}
      </Modal>
    </AdminSurface>
  );
}
