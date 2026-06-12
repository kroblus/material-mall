import { useCallback, useEffect, useMemo, useState } from 'react';
import { ReloadOutlined, RollbackOutlined, SyncOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  Modal,
  Row,
  Space,
  Spin,
  Statistic,
  Table,
  Tabs,
  Typography,
  message,
} from 'antd';
import type { TableColumnsType } from 'antd';
import { useTranslation } from 'react-i18next';
import {
  fetchAdminRefundPaymentAudits,
  fetchAdminSettlementPaymentAudits,
} from '../../api/paymentAudits';
import {
  createMerchantGroupRefund,
  fetchAdminRefunds,
  retryAdminRefund,
  runAdminPayoutMaintenance,
} from '../../api/refunds';
import { fetchAdminSettlements, retryAdminSettlementJob } from '../../api/settlements';
import type { SettlementJobType } from '../../api/settlements';
import type { Money } from '../../api/commerce';
import type {
  AdminPayoutMaintenanceResult,
  MerchantRefund,
  MerchantSettlement,
  PaymentAuditEvent,
} from '../../api/engagement';
import PaymentAuditTimeline from '../payments/PaymentAuditTimeline';
import PaymentStatusTag, {
  PaymentWorkflowSummary,
  PaymentStatusLegend,
  getPaymentWorkflowStage,
  isManualPaymentStatus,
  normalizePaymentStatus,
  terminalRefundStatuses,
  type PaymentWorkflowItem,
} from '../payments/PaymentStatusTag';
import { OptionalPaymentStatus } from '../payments/PaymentJobMeta';
import AdminSurface from '../../components/ui/AdminSurface';
import { formatCurrency } from '../../shared/lib/formatCurrency';

const { Text } = Typography;

interface RefundFormValues {
  reason?: string;
}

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

const dateTime = (value: string | undefined, language: string) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString(language);
};

const displaySubsidyStatus = (status?: string | null) => (
  normalizePaymentStatus(status) === 'PENDING' ? 'PENDING_SUBSIDY' : status
);

const requiresPlatformSubsidy = (settlement: MerchantSettlement) => (
  Number(settlement.platformDiscountAllocation || 0) > 0
);

export default function AdminRefunds() {
  const { t, i18n } = useTranslation();
  const [form] = Form.useForm<RefundFormValues>();
  const [settlements, setSettlements] = useState<MerchantSettlement[]>([]);
  const [refunds, setRefunds] = useState<MerchantRefund[]>([]);
  const [selectedSettlement, setSelectedSettlement] = useState<MerchantSettlement | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTitle, setAuditTitle] = useState('');
  const [auditEvents, setAuditEvents] = useState<PaymentAuditEvent[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [maintenanceRunning, setMaintenanceRunning] = useState(false);
  const [maintenanceResult, setMaintenanceResult] = useState<AdminPayoutMaintenanceResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [retryingAction, setRetryingAction] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [settlementItems, refundItems] = await Promise.all([
        fetchAdminSettlements(),
        fetchAdminRefunds(),
      ]);
      setSettlements(settlementItems);
      setRefunds(refundItems);
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.refunds.loadError')));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refundsByGroup = useMemo(() => {
    const entries = refunds.reduce<Array<[number, MerchantRefund]>>((result, refund) => {
      if (refund.merchantOrderGroupId !== undefined) {
        result.push([refund.merchantOrderGroupId, refund]);
      }
      return result;
    }, []);
    return new Map(entries);
  }, [refunds]);

  const settlementWorkflowItems = useCallback((settlement: MerchantSettlement): PaymentWorkflowItem[] => {
    const subsidyRequired = requiresPlatformSubsidy(settlement);
    const sharingStatus = settlement.profitSharingStatus || settlement.status;
    return [
      {
        label: t('manager.refunds.settlementJob', 'Settlement'),
        status: settlement.status,
        fallbackStatus: 'PENDING_SHARING',
      },
      {
        label: t('manager.refunds.sharingJob'),
        status: sharingStatus,
        fallbackStatus: 'PENDING',
        attempts: settlement.profitSharingAttempts,
        lastError: settlement.profitSharingLastError,
        retryable: isManualPaymentStatus(sharingStatus),
      },
      {
        label: t('manager.refunds.subsidyJob'),
        status: displaySubsidyStatus(settlement.platformSubsidyStatus),
        fallbackStatus: subsidyRequired ? 'PENDING_SUBSIDY' : undefined,
        attempts: settlement.platformSubsidyAttempts,
        lastError: settlement.platformSubsidyLastError,
        required: subsidyRequired,
        retryable: normalizePaymentStatus(settlement.platformSubsidyStatus) === 'MANUAL_REVIEW',
      },
    ];
  }, [t]);

  const refundWorkflowItems = useCallback((refund: MerchantRefund): PaymentWorkflowItem[] => [
    {
      label: t('manager.refunds.refundJob'),
      status: refund.status,
      attempts: refund.attempts,
      lastError: refund.lastError,
      retryable: normalizePaymentStatus(refund.status) === 'MANUAL_REVIEW',
    },
    {
      label: t('manager.refunds.providerStatus'),
      status: refund.providerStatus,
      required: false,
    },
  ], [t]);

  const stats = useMemo(() => ({
    refundable: settlements.filter((item) => (
      item.merchantOrderGroupId !== undefined
      && Number(item.customerPaidAllocation || 0) > 0
      && !refundsByGroup.has(item.merchantOrderGroupId)
    )).length,
    active: refunds.filter((item) => !terminalRefundStatuses.has(item.status || '')).length,
    manual: (
      settlements.filter((item) => getPaymentWorkflowStage(settlementWorkflowItems(item)) === 'manual-review').length
      + refunds.filter((item) => getPaymentWorkflowStage(refundWorkflowItems(item)) === 'manual-review').length
    ),
  }), [refunds, refundWorkflowItems, refundsByGroup, settlementWorkflowItems, settlements]);

  const money = (value: Money | undefined) => formatCurrency(Number(value || 0), i18n.language);

  const openRefund = (settlement: MerchantSettlement) => {
    setSelectedSettlement(settlement);
    form.setFieldsValue({ reason: '' });
  };

  const openAuditTimeline = async (
    title: string,
    loader: () => Promise<PaymentAuditEvent[]>,
  ) => {
    setAuditTitle(title);
    setAuditEvents([]);
    setAuditOpen(true);
    setAuditLoading(true);
    try {
      setAuditEvents(await loader());
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.refunds.auditLoadError')));
    } finally {
      setAuditLoading(false);
    }
  };

  const openSettlementAudit = (settlement: MerchantSettlement) => {
    if (settlement.merchantOrderGroupId === undefined) {
      message.error(t('manager.refunds.auditLoadError'));
      return;
    }
    const merchantOrderGroupId = settlement.merchantOrderGroupId;
    openAuditTimeline(
      t('manager.refunds.settlementAuditTitle', {
        orderId: settlement.orderId,
        shopName: settlement.shopName,
      }),
      () => fetchAdminSettlementPaymentAudits(merchantOrderGroupId),
    );
  };

  const openRefundAudit = (refund: MerchantRefund) => {
    if (refund.merchantRefundRecordId === undefined) {
      message.error(t('manager.refunds.auditLoadError'));
      return;
    }
    const merchantRefundRecordId = refund.merchantRefundRecordId;
    openAuditTimeline(
      t('manager.refunds.refundAuditTitle', {
        reference: refund.refundReference,
        shopName: refund.merchantName,
      }),
      () => fetchAdminRefundPaymentAudits(merchantRefundRecordId),
    );
  };

  const submitRefund = async () => {
    if (selectedSettlement?.merchantOrderGroupId === undefined) {
      message.error(t('manager.refunds.createError'));
      return;
    }

    const { reason } = await form.validateFields();
    setSubmitting(true);
    try {
      await createMerchantGroupRefund(selectedSettlement.merchantOrderGroupId, reason);
      message.success(t('manager.refunds.created'));
      setSelectedSettlement(null);
      form.resetFields();
      await loadData();
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.refunds.createError')));
    } finally {
      setSubmitting(false);
    }
  };

  const queueSettlementRetry = async (
    settlement: MerchantSettlement,
    jobType: SettlementJobType,
  ) => {
    if (settlement.merchantOrderGroupId === undefined) {
      message.error(t('manager.refunds.retryError'));
      return;
    }
    const actionKey = `settlement-${settlement.merchantOrderGroupId}-${jobType}`;
    setRetryingAction(actionKey);
    try {
      await retryAdminSettlementJob(settlement.merchantOrderGroupId, jobType);
      message.success(t('manager.refunds.retryQueued'));
      await loadData();
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.refunds.retryError')));
    } finally {
      setRetryingAction(null);
    }
  };

  const queueRefundRetry = async (refund: MerchantRefund) => {
    if (refund.merchantRefundRecordId === undefined) {
      message.error(t('manager.refunds.retryError'));
      return;
    }
    const actionKey = `refund-${refund.merchantRefundRecordId}`;
    setRetryingAction(actionKey);
    try {
      await retryAdminRefund(refund.merchantRefundRecordId);
      message.success(t('manager.refunds.retryQueued'));
      await loadData();
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.refunds.retryError')));
    } finally {
      setRetryingAction(null);
    }
  };

  const runMaintenance = async () => {
    setMaintenanceRunning(true);
    try {
      const result = await runAdminPayoutMaintenance();
      setMaintenanceResult(result);
      message.success(t('manager.refunds.maintenanceSuccess'));
      await loadData();
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.refunds.maintenanceError')));
    } finally {
      setMaintenanceRunning(false);
    }
  };

  const settlementRetryActions = (settlement: MerchantSettlement) => {
    const actions = [
      <Button key="audit" size="small" onClick={() => openSettlementAudit(settlement)}>
        {t('manager.refunds.viewAudit')}
      </Button>,
    ];
    if (isManualPaymentStatus(settlement.profitSharingStatus) || isManualPaymentStatus(settlement.status)) {
      const actionKey = `settlement-${settlement.merchantOrderGroupId}-profit-sharing`;
      actions.push(
        <Button
          key="profit-sharing"
          size="small"
          onClick={() => queueSettlementRetry(settlement, 'profit-sharing')}
          loading={retryingAction === actionKey}
        >
          {t('manager.refunds.retrySharing')}
        </Button>,
      );
    }
    if (normalizePaymentStatus(settlement.platformSubsidyStatus) === 'MANUAL_REVIEW') {
      const actionKey = `settlement-${settlement.merchantOrderGroupId}-platform-subsidy`;
      actions.push(
        <Button
          key="platform-subsidy"
          size="small"
          onClick={() => queueSettlementRetry(settlement, 'platform-subsidy')}
          loading={retryingAction === actionKey}
        >
          {t('manager.refunds.retrySubsidy')}
        </Button>,
      );
    }
    return actions;
  };

  const settlementColumns: TableColumnsType<MerchantSettlement> = [
    {
      title: t('manager.refunds.order'),
      dataIndex: 'orderId',
      render: (value: MerchantSettlement['orderId']) => (value === undefined ? '-' : `#${value}`),
    },
    { title: t('manager.refunds.shop'), dataIndex: 'shopName' },
    { title: t('manager.refunds.customerPaid'), dataIndex: 'customerPaidAllocation', render: money },
    { title: t('manager.refunds.subsidy'), dataIndex: 'platformDiscountAllocation', render: money },
    { title: t('manager.refunds.commission'), dataIndex: 'commissionAmount', render: money },
    {
      title: t('manager.refunds.settlementStatus'),
      dataIndex: 'status',
      render: (status: MerchantSettlement['status']) => (
        <PaymentStatusTag status={status} fallbackStatus="PENDING_SHARING" />
      ),
    },
    {
      title: t('manager.refunds.sharingStatus'),
      dataIndex: 'profitSharingStatus',
      render: (status: MerchantSettlement['profitSharingStatus'] = 'PENDING') => (
        <PaymentStatusTag status={status} fallbackStatus="PENDING" />
      ),
    },
    {
      title: t('manager.refunds.subsidyStatus'),
      dataIndex: 'platformSubsidyStatus',
      render: (status: MerchantSettlement['platformSubsidyStatus'], settlement) => (
        <OptionalPaymentStatus
          status={displaySubsidyStatus(status)}
          fallbackStatus={Number(settlement.platformDiscountAllocation || 0) > 0 ? 'PENDING_SUBSIDY' : undefined}
          notRequired={Number(settlement.platformDiscountAllocation || 0) <= 0}
        />
      ),
    },
    {
      title: t('manager.refunds.workflow', 'Workflow'),
      key: 'workflow',
      render: (_, settlement) => (
        <PaymentWorkflowSummary items={settlementWorkflowItems(settlement)} />
      ),
    },
    {
      title: t('manager.refunds.action'),
      key: 'action',
      render: (_, settlement) => {
        const refund = settlement.merchantOrderGroupId === undefined
          ? undefined
          : refundsByGroup.get(settlement.merchantOrderGroupId);
        const retryActions = settlementRetryActions(settlement);
        return (
          <Space direction="vertical" size={8}>
            {refund ? (
              <PaymentStatusTag status={refund.status} />
            ) : (
              <Button
                type="primary"
                size="small"
                icon={<RollbackOutlined />}
                onClick={() => openRefund(settlement)}
                disabled={
                  settlement.merchantOrderGroupId === undefined
                  || Number(settlement.customerPaidAllocation || 0) <= 0
                }
              >
                {t('manager.refunds.request')}
              </Button>
            )}
            {retryActions.length > 0 ? retryActions : null}
          </Space>
        );
      },
    },
  ];

  const refundColumns: TableColumnsType<MerchantRefund> = [
    { title: t('manager.refunds.reference'), dataIndex: 'refundReference' },
    {
      title: t('manager.refunds.order'),
      dataIndex: 'orderId',
      render: (value: MerchantRefund['orderId']) => (value === undefined ? '-' : `#${value}`),
    },
    { title: t('manager.refunds.shop'), dataIndex: 'merchantName' },
    { title: t('manager.refunds.amount'), dataIndex: 'amount', render: money },
    {
      title: t('manager.refunds.stage'),
      dataIndex: 'status',
      render: (status: MerchantRefund['status']) => <PaymentStatusTag status={status} />,
    },
    {
      title: t('manager.refunds.providerStatus'),
      dataIndex: 'providerStatus',
      render: (value: MerchantRefund['providerStatus']) => <PaymentStatusTag status={value} />,
    },
    {
      title: t('manager.refunds.workflow', 'Workflow'),
      key: 'workflow',
      render: (_, refund) => <PaymentWorkflowSummary items={refundWorkflowItems(refund)} />,
    },
    {
      title: t('manager.refunds.createdAt'),
      dataIndex: 'createdAt',
      render: (value: MerchantRefund['createdAt']) => dateTime(value, i18n.language),
    },
    {
      title: t('manager.refunds.action'),
      key: 'action',
      render: (_, refund) => (
        <Space direction="vertical" size={8}>
          <Button size="small" onClick={() => openRefundAudit(refund)}>
            {t('manager.refunds.viewAudit')}
          </Button>
          {normalizePaymentStatus(refund.status) === 'MANUAL_REVIEW' ? (
            <Button
              size="small"
              onClick={() => queueRefundRetry(refund)}
              loading={retryingAction === `refund-${refund.merchantRefundRecordId}`}
            >
              {t('manager.refunds.retryRefund')}
            </Button>
          ) : null}
        </Space>
      ),
    },
  ];

  return (
    <AdminSurface
      eyebrow={t('manager.refunds.eyebrow')}
      title={t('manager.refunds.title')}
      subtitle={t('manager.refunds.subtitle')}
      actions={(
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={loadData} disabled={maintenanceRunning}>
            {t('manager.refunds.refresh')}
          </Button>
          <Button
            type="primary"
            icon={<SyncOutlined />}
            loading={maintenanceRunning}
            onClick={runMaintenance}
          >
            {t('manager.refunds.runMaintenance')}
          </Button>
        </Space>
      )}
    >
      <Alert
        showIcon
        type="info"
        message={t('manager.refunds.scopeTitle')}
        description={t('manager.refunds.scopeDescription')}
        style={{ marginBottom: 16 }}
      />
      <PaymentStatusLegend
        statuses={[
          'PENDING_SHARING_RETURN',
          'PENDING_SUBSIDY_RETURN',
          'PENDING_REFUND',
          'REFUND_PROCESSING',
          'REFUNDED',
          'MANUAL_REVIEW',
        ]}
      />

      {maintenanceResult ? (
        <Alert
          showIcon
          type="success"
          message={t('manager.refunds.maintenanceResultTitle')}
          description={t('manager.refunds.maintenanceResultDescription', {
            subsidies: maintenanceResult.subsidyRecordsScanned,
            sharing: maintenanceResult.profitSharingRecordsScanned,
            refunds: maintenanceResult.refundRecordsScanned,
          })}
          style={{ marginBottom: 16 }}
        />
      ) : null}

      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} md={8}>
          <Card><Statistic title={t('manager.refunds.refundable')} value={stats.refundable} /></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card><Statistic title={t('manager.refunds.active')} value={stats.active} /></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card><Statistic title={t('manager.refunds.manual')} value={stats.manual} /></Card>
        </Col>
      </Row>

      <Tabs
        items={[
          {
            key: 'settlements',
            label: t('manager.refunds.settlementTab'),
            children: (
              <Table
                loading={loading}
                rowKey="merchantOrderGroupId"
                dataSource={settlements}
                columns={settlementColumns}
                scroll={{ x: 1600 }}
                locale={{ emptyText: <Empty description={t('manager.refunds.noSettlements')} /> }}
              />
            ),
          },
          {
            key: 'workOrders',
            label: t('manager.refunds.workOrderTab'),
            children: (
              <Table
                loading={loading}
                rowKey="merchantRefundRecordId"
                dataSource={refunds}
                columns={refundColumns}
                scroll={{ x: 1450 }}
                locale={{ emptyText: <Empty description={t('manager.refunds.noRefunds')} /> }}
              />
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(selectedSettlement)}
        title={t('manager.refunds.modalTitle')}
        okText={t('manager.refunds.confirm')}
        cancelText={t('manager.refunds.cancel')}
        confirmLoading={submitting}
        onOk={submitRefund}
        onCancel={() => setSelectedSettlement(null)}
        destroyOnClose
      >
        {selectedSettlement && (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Text>
              {t('manager.refunds.modalSummary', {
                orderId: selectedSettlement.orderId,
                shopName: selectedSettlement.shopName,
                amount: money(selectedSettlement.customerPaidAllocation),
              })}
            </Text>
            <Form form={form} layout="vertical" style={{ width: '100%' }}>
              <Form.Item
                name="reason"
                label={t('manager.refunds.reason')}
                rules={[{ required: true, message: t('manager.refunds.reasonRequired') }]}
              >
                <Input.TextArea rows={4} maxLength={80} showCount />
              </Form.Item>
            </Form>
          </Space>
        )}
      </Modal>

      <Modal
        open={auditOpen}
        title={auditTitle || t('manager.refunds.auditTitle')}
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
