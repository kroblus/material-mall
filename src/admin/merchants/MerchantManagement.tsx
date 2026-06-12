import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { TableProps } from 'antd';
import apiClient from '../../api/client';
import { asArray, type ApiId } from '../../api/commerce';
import type { Merchant, MerchantPayload, MerchantStatus, PaymentOnboardingStatus } from '../../api/catalog';
import { getApiErrorMessage } from '../../api/errors';
import {
  fetchMerchants,
  updateMerchant,
  updateMerchantPaymentOnboardingStatus,
  updateMerchantStatus,
} from '../../api/merchants';
import type { UserProfile } from '../../api/session';
import AdminSurface from '../../components/ui/AdminSurface';
import PaymentOnboardingStatusTag from '../payments/PaymentOnboardingStatusTag';

const { Text } = Typography;

const statusColor: Record<string, string> = {
  Pending: 'gold',
  Approved: 'green',
  Rejected: 'red',
};

const paymentOnboardingOptions: Array<{ value: PaymentOnboardingStatus; label: string }> = [
  { value: 'NOT_STARTED', label: 'NOT_STARTED' },
  { value: 'PENDING', label: 'PENDING' },
  { value: 'COMPLETED', label: 'COMPLETED' },
  { value: 'REJECTED', label: 'REJECTED' },
];

interface MerchantRow extends Merchant {
  ownerName: string;
  ownerEmail: string;
}

interface MerchantEditValues {
  shopName: string;
  shopPhone: string;
  shopDescription: string;
}

interface PaymentOnboardingFormValues {
  status: PaymentOnboardingStatus;
  wechatSubMerchantId?: string;
}

interface RejectMerchantFormValues {
  reviewNote: string;
}

type MerchantColumns = NonNullable<TableProps<MerchantRow>['columns']>;

const formatDateTime = (value?: string | null): string => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString();
};

const getMerchantId = (record: Merchant): ApiId | undefined => record.merchantId;

const getMerchantOwnerKey = (record: Merchant): string => (
  record.user === undefined || record.user === null ? '' : String(record.user)
);

const getUserName = (user: UserProfile | undefined): string => {
  if (!user) return '';
  return `${user.firstName || ''} ${user.lastName || ''}`.trim();
};

const getRowKey = (record: MerchantRow): string => (
  String(record.merchantId ?? record.user ?? record.shopName ?? 'merchant')
);

export default function MerchantManagement() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [savingAction, setSavingAction] = useState(false);
  const [editingMerchant, setEditingMerchant] = useState<MerchantRow | null>(null);
  const [editingPaymentOnboarding, setEditingPaymentOnboarding] = useState<MerchantRow | null>(null);
  const [rejectingMerchant, setRejectingMerchant] = useState<MerchantRow | null>(null);
  const [editForm] = Form.useForm<MerchantEditValues>();
  const [paymentOnboardingForm] = Form.useForm<PaymentOnboardingFormValues>();
  const [rejectForm] = Form.useForm<RejectMerchantFormValues>();

  const usersById = useMemo(() => new Map(
    users
      .filter((user) => user.userId !== undefined && user.userId !== null)
      .map((user) => [String(user.userId), user]),
  ), [users]);

  const rows = useMemo<MerchantRow[]>(() => merchants.map((merchant) => {
    const owner = usersById.get(getMerchantOwnerKey(merchant));
    return {
      ...merchant,
      ownerName: getUserName(owner),
      ownerEmail: owner?.email || '',
    };
  }), [merchants, usersById]);

  const loadMerchants = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [merchantItems, usersResponse] = await Promise.all([
        fetchMerchants(),
        apiClient.get<UserProfile[]>('/api/users'),
      ]);
      setMerchants(merchantItems || []);
      setUsers(asArray<UserProfile>(usersResponse.data));
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Merchants could not be loaded');
      setLoadError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMerchants();
  }, [loadMerchants]);

  const openEdit = (record: MerchantRow) => {
    setEditingMerchant(record);
    editForm.setFieldsValue({
      shopName: record.shopName || '',
      shopPhone: record.shopPhone || '',
      shopDescription: record.shopDescription || '',
    });
  };

  const handleSave = async () => {
    if (!editingMerchant) return;
    const merchantId = getMerchantId(editingMerchant);
    if (!merchantId) {
      message.error('Merchant ID is missing');
      return;
    }

    const values = await editForm.validateFields();
    const payload: MerchantPayload = {
      shopName: values.shopName,
      shopPhone: values.shopPhone,
      shopDescription: values.shopDescription,
      shopStatus: editingMerchant.shopStatus || 'Pending',
      submittedAt: editingMerchant.submittedAt ?? null,
      reviewedAt: editingMerchant.reviewedAt ?? null,
      reviewNote: editingMerchant.reviewNote ?? null,
      paymentOnboardingStatus: editingMerchant.paymentOnboardingStatus || 'NOT_STARTED',
      wechatSubMerchantId: editingMerchant.wechatSubMerchantId || null,
      user: editingMerchant.user,
    };

    setSavingAction(true);
    try {
      await updateMerchant(merchantId, payload);
      message.success('Merchant updated');
      setEditingMerchant(null);
      await loadMerchants();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Merchant could not be updated'));
    } finally {
      setSavingAction(false);
    }
  };

  const handleApprove = async (record: MerchantRow) => {
    const merchantId = getMerchantId(record);
    if (!merchantId) {
      message.error('Merchant ID is missing');
      return;
    }

    try {
      await updateMerchantStatus(merchantId, 'Approved');
      message.success('Merchant approved');
      await loadMerchants();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Merchant could not be approved'));
    }
  };

  const openPaymentOnboarding = (record: MerchantRow, status: PaymentOnboardingStatus) => {
    setEditingPaymentOnboarding(record);
    paymentOnboardingForm.setFieldsValue({
      status,
      wechatSubMerchantId: record.wechatSubMerchantId || '',
    });
  };

  const handlePaymentOnboardingSave = async () => {
    if (!editingPaymentOnboarding) return;
    const merchantId = getMerchantId(editingPaymentOnboarding);
    if (!merchantId) {
      message.error('Merchant ID is missing');
      return;
    }

    const values = await paymentOnboardingForm.validateFields();
    setSavingAction(true);
    try {
      await updateMerchantPaymentOnboardingStatus(
        merchantId,
        values.status,
        values.wechatSubMerchantId?.trim() || undefined,
      );
      message.success('Payment onboarding status updated');
      setEditingPaymentOnboarding(null);
      await loadMerchants();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Payment onboarding status could not be updated'));
    } finally {
      setSavingAction(false);
    }
  };

  const openReject = (record: MerchantRow) => {
    setRejectingMerchant(record);
    rejectForm.resetFields();
  };

  const handleReject = async () => {
    if (!rejectingMerchant) return;
    const merchantId = getMerchantId(rejectingMerchant);
    if (!merchantId) {
      message.error('Merchant ID is missing');
      return;
    }

    const values = await rejectForm.validateFields();
    setSavingAction(true);
    try {
      await updateMerchantStatus(merchantId, 'Rejected', values.reviewNote);
      message.success('Merchant rejected');
      setRejectingMerchant(null);
      await loadMerchants();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Merchant could not be rejected'));
    } finally {
      setSavingAction(false);
    }
  };

  const columns: MerchantColumns = [
    {
      title: 'Shop',
      dataIndex: 'shopName',
      key: 'shopName',
      render: (shopName: MerchantRow['shopName'], record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{shopName || 'Unnamed shop'}</Text>
          <Text type="secondary">{record.shopPhone || '-'}</Text>
        </Space>
      ),
    },
    {
      title: 'Owner',
      key: 'owner',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text>{record.ownerName || 'Unknown user'}</Text>
          <Text type="secondary">{record.ownerEmail || '-'}</Text>
        </Space>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'shopStatus',
      key: 'shopStatus',
      render: (status: MerchantStatus | undefined, record) => (
        <Space direction="vertical" size={0}>
          <Tag color={statusColor[status || 'Pending'] || 'default'}>{status || 'Pending'}</Tag>
          {record.reviewNote && <Text type="danger">{record.reviewNote}</Text>}
        </Space>
      ),
    },
    {
      title: 'Review dates',
      key: 'reviewDates',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text>Submitted: {formatDateTime(record.submittedAt)}</Text>
          <Text type="secondary">Reviewed: {formatDateTime(record.reviewedAt)}</Text>
        </Space>
      ),
    },
    {
      title: 'WeChat onboarding',
      dataIndex: 'paymentOnboardingStatus',
      key: 'paymentOnboardingStatus',
      render: (status: PaymentOnboardingStatus | undefined, record) => (
        <Space direction="vertical" size={0}>
          <PaymentOnboardingStatusTag status={status || 'NOT_STARTED'} />
          <Select<PaymentOnboardingStatus>
            aria-label={`Update WeChat onboarding for ${record.shopName || 'merchant'}`}
            value={status || 'NOT_STARTED'}
            style={{ width: 150 }}
            onChange={(value) => openPaymentOnboarding(record, value)}
            options={paymentOnboardingOptions}
          />
          <Text type="secondary">{record.wechatSubMerchantId || 'No sub-merchant ID'}</Text>
        </Space>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space wrap>
          <Popconfirm
            title="Approve this merchant?"
            description="Approved merchants can publish products for review."
            onConfirm={() => handleApprove(record)}
            okText="Approve"
            cancelText="Cancel"
          >
            <Button type="primary" disabled={record.shopStatus === 'Approved'}>Approve</Button>
          </Popconfirm>
          <Button onClick={() => openReject(record)}>Reject</Button>
          <Button onClick={() => openEdit(record)}>Edit</Button>
        </Space>
      ),
    },
  ];

  return (
    <AdminSurface
      eyebrow="Merchants"
      title="Merchant management"
      subtitle="Review shop applications, update shop details, and keep seller access legible."
      actions={null}
    >
      {loadError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message={loadError}
        />
      )}

      <Table<MerchantRow>
        loading={loading}
        columns={columns}
        dataSource={rows}
        rowKey={getRowKey}
        scroll={{ x: 1000 }}
        pagination={{ pageSize: 8 }}
        locale={{ emptyText: <Empty description="No merchant applications yet." /> }}
      />

      <Modal
        title="Edit merchant"
        open={Boolean(editingMerchant)}
        onOk={handleSave}
        onCancel={() => setEditingMerchant(null)}
        confirmLoading={savingAction}
        destroyOnClose
      >
        <Form<MerchantEditValues> form={editForm} layout="vertical">
          <Form.Item name="shopName" label="Shop name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="shopPhone" label="Shop phone" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="shopDescription" label="Shop description" rules={[{ required: true }]}>
            <Input.TextArea rows={4} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Update WeChat onboarding"
        open={Boolean(editingPaymentOnboarding)}
        onOk={handlePaymentOnboardingSave}
        onCancel={() => setEditingPaymentOnboarding(null)}
        confirmLoading={savingAction}
        destroyOnClose
      >
        <Form<PaymentOnboardingFormValues> form={paymentOnboardingForm} layout="vertical">
          <Form.Item name="status" label="Status">
            <Input disabled />
          </Form.Item>
          <Form.Item
            name="wechatSubMerchantId"
            label="WeChat Pay sub-merchant ID"
            dependencies={['status']}
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value?: string) {
                  if (getFieldValue('status') === 'COMPLETED' && !value?.trim()) {
                    return Promise.reject(new Error('Sub-merchant ID is required for completed onboarding'));
                  }
                  return Promise.resolve();
                },
              }),
              { max: 32 },
            ]}
          >
            <Input placeholder="Enter the WeChat Pay secondary merchant ID" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Reject merchant"
        open={Boolean(rejectingMerchant)}
        onOk={handleReject}
        onCancel={() => setRejectingMerchant(null)}
        confirmLoading={savingAction}
        destroyOnClose
      >
        <Form<RejectMerchantFormValues> form={rejectForm} layout="vertical">
          <Form.Item label="Shop">
            <Input value={rejectingMerchant?.shopName || ''} disabled />
          </Form.Item>
          <Form.Item
            name="reviewNote"
            label="Reason"
            rules={[{ required: true, message: 'Please explain why this merchant was rejected' }]}
          >
            <Input.TextArea rows={4} placeholder="Tell the merchant what needs to change." />
          </Form.Item>
        </Form>
      </Modal>
    </AdminSurface>
  );
}
