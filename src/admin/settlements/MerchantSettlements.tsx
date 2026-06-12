import { useCallback, useEffect, useMemo, useState } from 'react';
import { ReloadOutlined } from '@ant-design/icons';
import { Button, Card, Col, Empty, Row, Statistic, Table, message } from 'antd';
import type { TableColumnsType } from 'antd';
import { useTranslation } from 'react-i18next';
import { fetchMerchantSettlements } from '../../api/settlements';
import type { Money } from '../../api/commerce';
import type { MerchantSettlement } from '../../api/engagement';
import PaymentStatusTag, {
  PaymentStatusLegend,
  isManualPaymentStatus,
  normalizePaymentStatus,
} from '../payments/PaymentStatusTag';
import { OptionalPaymentStatus, PaymentJobAttempts, PaymentJobIssues } from '../payments/PaymentJobMeta';
import AdminSurface from '../../components/ui/AdminSurface';
import { formatCurrency } from '../../shared/lib/formatCurrency';

interface SettlementTotals {
  receivable: number;
  commission: number;
  subsidy: number;
  review: number;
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

const formatSettlementDate = (value: string | undefined, language: string) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString(language);
};

const displaySubsidyStatus = (status?: string | null) => (
  normalizePaymentStatus(status) === 'PENDING' ? 'PENDING_SUBSIDY' : status
);

export default function MerchantSettlements() {
  const { t, i18n } = useTranslation();
  const [settlements, setSettlements] = useState<MerchantSettlement[]>([]);
  const [loading, setLoading] = useState(false);

  const loadSettlements = useCallback(async () => {
    setLoading(true);
    try {
      setSettlements(await fetchMerchantSettlements());
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.settlements.loadError')));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadSettlements();
  }, [loadSettlements]);

  const totals = useMemo<SettlementTotals>(() => settlements.reduce<SettlementTotals>((result, settlement) => ({
    receivable: result.receivable + Number(settlement.merchantReceivable || 0),
    commission: result.commission + Number(settlement.commissionAmount || 0),
    subsidy: result.subsidy + Number(settlement.platformDiscountAllocation || 0),
    review: result.review + (
      isManualPaymentStatus(settlement.status)
      || isManualPaymentStatus(settlement.profitSharingStatus)
      || isManualPaymentStatus(settlement.platformSubsidyStatus)
        ? 1
        : 0
    ),
  }), { receivable: 0, commission: 0, subsidy: 0, review: 0 }), [settlements]);

  const money = (value: Money | undefined) => formatCurrency(Number(value || 0), i18n.language);

  const columns: TableColumnsType<MerchantSettlement> = [
    {
      title: t('manager.settlements.order'),
      dataIndex: 'orderId',
      render: (value: MerchantSettlement['orderId']) => (value === undefined ? '-' : `#${value}`),
    },
    { title: t('manager.settlements.subtotal'), dataIndex: 'productSubtotal', render: money },
    { title: t('manager.settlements.merchantDiscount'), dataIndex: 'merchantDiscount', render: money },
    { title: t('manager.settlements.platformSubsidy'), dataIndex: 'platformDiscountAllocation', render: money },
    { title: t('manager.settlements.customerPaid'), dataIndex: 'customerPaidAllocation', render: money },
    { title: t('manager.settlements.commission'), dataIndex: 'commissionAmount', render: money },
    { title: t('manager.settlements.receivable'), dataIndex: 'merchantReceivable', render: money },
    {
      title: t('manager.settlements.settlementStatus'),
      dataIndex: 'status',
      render: (status: MerchantSettlement['status']) => (
        <PaymentStatusTag status={status} fallbackStatus="PENDING_SHARING" />
      ),
    },
    {
      title: t('manager.settlements.sharingStatus'),
      dataIndex: 'profitSharingStatus',
      render: (status: MerchantSettlement['profitSharingStatus'] = 'PENDING') => (
        <PaymentStatusTag status={status} fallbackStatus="PENDING" />
      ),
    },
    {
      title: t('manager.settlements.subsidyStatus'),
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
      title: t('manager.settlements.jobAttempts'),
      key: 'jobAttempts',
      render: (_, settlement) => (
        <PaymentJobAttempts
          items={[
            {
              label: t('manager.settlements.sharingJob'),
              attempts: settlement.profitSharingAttempts,
            },
            {
              label: t('manager.settlements.subsidyJob'),
              attempts: settlement.platformSubsidyAttempts,
            },
          ]}
        />
      ),
    },
    {
      title: t('manager.settlements.issue'),
      key: 'issue',
      render: (_, settlement) => (
        <PaymentJobIssues messages={[
          settlement.profitSharingLastError,
          settlement.platformSubsidyLastError,
        ]}
        />
      ),
    },
    {
      title: t('manager.settlements.createdAt'),
      dataIndex: 'createdAt',
      render: (value: MerchantSettlement['createdAt']) => formatSettlementDate(value, i18n.language),
    },
  ];

  return (
    <AdminSurface
      eyebrow={t('manager.settlements.eyebrow')}
      title={t('manager.settlements.title')}
      subtitle={t('manager.settlements.subtitle')}
      actions={<Button icon={<ReloadOutlined />} onClick={loadSettlements}>{t('manager.settlements.refresh')}</Button>}
    >
      <PaymentStatusLegend
        statuses={['PENDING_SHARING', 'PROCESSING', 'SHARED', 'PENDING_SUBSIDY', 'SUCCESS', 'MANUAL_REVIEW']}
      />
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} md={6}>
          <Card><Statistic title={t('manager.settlements.receivable')} value={money(totals.receivable)} /></Card>
        </Col>
        <Col xs={24} md={6}>
          <Card><Statistic title={t('manager.settlements.commission')} value={money(totals.commission)} /></Card>
        </Col>
        <Col xs={24} md={6}>
          <Card><Statistic title={t('manager.settlements.platformSubsidy')} value={money(totals.subsidy)} /></Card>
        </Col>
        <Col xs={24} md={6}>
          <Card><Statistic title={t('manager.settlements.review')} value={totals.review} /></Card>
        </Col>
      </Row>
      <Table
        loading={loading}
        rowKey="merchantOrderGroupId"
        dataSource={settlements}
        scroll={{ x: 1500 }}
        locale={{ emptyText: <Empty description={t('manager.settlements.empty')} /> }}
        columns={columns}
      />
    </AdminSurface>
  );
}
