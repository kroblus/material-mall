import { useCallback, useEffect, useState } from 'react';
import { Button, DatePicker, Empty, Form, Input, InputNumber, Modal, Select, Space, Switch, Table, Tag, message } from 'antd';
import type { TableColumnsType } from 'antd';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { PlusOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { ApiId } from '../../api/commerce';
import type { Coupon, CouponDiscountType, CouponPayload } from '../../api/catalog';
import { formatCurrency } from '../../shared/lib/formatCurrency';

const { RangePicker } = DatePicker;

interface CouponTableProps {
  loadCoupons: () => Promise<Coupon[]>;
  createCoupon: (payload: CouponPayload) => Promise<unknown>;
  updateCoupon: (couponId: ApiId, payload: CouponPayload) => Promise<unknown>;
}

interface CouponFormValues {
  name?: string;
  discountType?: CouponDiscountType;
  discountValue?: number | string;
  minimumSpend?: number | string;
  validity?: Array<Dayjs | null>;
  totalUsageLimit?: number | null;
  perUserUsageLimit?: number | null;
  enabled?: boolean;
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

const formatDateTime = (value: string | null | undefined) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

const toNullableInteger = (value: CouponFormValues['totalUsageLimit']) => (
  value === undefined || value === null ? null : Number(value)
);

const formValues = (coupon: Partial<Coupon> | null): CouponFormValues => ({
  name: coupon?.name,
  discountType: coupon?.discountType,
  discountValue: coupon?.discountType === 'PERCENTAGE'
    ? Number(coupon.discountValue || 0) * 100
    : coupon?.discountValue,
  minimumSpend: coupon?.minimumSpend,
  validity: coupon?.validFrom || coupon?.validUntil
    ? [
      coupon.validFrom ? dayjs(coupon.validFrom) : null,
      coupon.validUntil ? dayjs(coupon.validUntil) : null,
    ]
    : undefined,
  totalUsageLimit: coupon?.totalUsageLimit,
  perUserUsageLimit: coupon?.perUserUsageLimit,
  enabled: coupon?.enabled,
});

const requestPayload = (values: CouponFormValues): CouponPayload => {
  const discountType = values.discountType || 'FIXED';
  return {
    name: values.name,
    discountType,
    discountValue: discountType === 'PERCENTAGE'
      ? Number(values.discountValue || 0) / 100
      : Number(values.discountValue || 0),
    minimumSpend: Number(values.minimumSpend || 0),
    validFrom: values.validity?.[0]?.toISOString() || null,
    validUntil: values.validity?.[1]?.toISOString() || null,
    totalUsageLimit: toNullableInteger(values.totalUsageLimit),
    perUserUsageLimit: toNullableInteger(values.perUserUsageLimit),
    enabled: Boolean(values.enabled),
  };
};

export default function CouponTable({ loadCoupons, createCoupon, updateCoupon }: CouponTableProps) {
  const { t, i18n } = useTranslation();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Partial<Coupon> | null>(null);
  const [form] = Form.useForm<CouponFormValues>();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCoupons(await loadCoupons());
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.coupons.loadError', 'Coupons could not be loaded')));
    } finally {
      setLoading(false);
    }
  }, [loadCoupons, t]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingCoupon({});
    form.setFieldsValue({
      name: '',
      discountType: 'FIXED',
      discountValue: 10,
      minimumSpend: 0,
      enabled: true,
    });
  };

  const openEdit = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    form.setFieldsValue(formValues(coupon));
  };

  const save = async () => {
    if (!editingCoupon) return;

    const values = await form.validateFields();
    setSaving(true);
    try {
      const payload = requestPayload(values);
      if (editingCoupon.couponId !== undefined) {
        await updateCoupon(editingCoupon.couponId, payload);
      } else {
        await createCoupon(payload);
      }
      message.success(t('manager.coupons.saved', 'Coupon saved'));
      setEditingCoupon(null);
      await load();
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.coupons.saveError', 'Coupon could not be saved')));
    } finally {
      setSaving(false);
    }
  };

  const money = (value: Coupon['discountValue'] | Coupon['minimumSpend']) => (
    formatCurrency(Number(value || 0), i18n.language)
  );

  const dateTime = (value: string | null | undefined) => {
    const date = formatDateTime(value);
    return date ? date.toLocaleString(i18n.language) : '-';
  };

  const columns: TableColumnsType<Coupon> = [
    { title: t('manager.coupons.name', 'Name'), dataIndex: 'name' },
    {
      title: t('manager.coupons.discount', 'Discount'),
      render: (_, record) => (record.discountType === 'PERCENTAGE'
        ? t('manager.coupons.percentageValue', '{{value}}%', { value: Number(record.discountValue || 0) * 100 })
        : money(record.discountValue)),
    },
    {
      title: t('manager.coupons.minimumSpend', 'Minimum spend'),
      dataIndex: 'minimumSpend',
      render: (value: Coupon['minimumSpend']) => money(value),
    },
    {
      title: t('manager.coupons.validity', 'Validity'),
      render: (_, record) => `${dateTime(record.validFrom)} - ${dateTime(record.validUntil)}`,
    },
    {
      title: t('manager.coupons.usage', 'Usage'),
      render: (_, record) => `${record.usedCount || 0} / ${record.totalUsageLimit || t('manager.coupons.unlimited', 'Unlimited')}`,
    },
    {
      title: t('manager.coupons.perUserLimit', 'Per-user limit'),
      dataIndex: 'perUserUsageLimit',
      render: (value: Coupon['perUserUsageLimit']) => value || t('manager.coupons.unlimited', 'Unlimited'),
    },
    {
      title: t('manager.coupons.status', 'Status'),
      dataIndex: 'enabled',
      render: (enabled: Coupon['enabled']) => (
        <Tag color={enabled ? 'green' : 'default'}>
          {enabled ? t('manager.coupons.active', 'Active') : t('manager.coupons.paused', 'Paused')}
        </Tag>
      ),
    },
    {
      title: t('manager.coupons.actions', 'Actions'),
      render: (_, record) => <Button onClick={() => openEdit(record)}>{t('manager.coupons.edit', 'Edit')}</Button>,
    },
  ];

  return (
    <>
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          {t('manager.coupons.create', 'Create coupon')}
        </Button>
        <Table
          rowKey="couponId"
          loading={loading}
          dataSource={coupons}
          scroll={{ x: 980 }}
          locale={{ emptyText: <Empty description={t('manager.coupons.empty', 'No coupons yet.')} /> }}
          columns={columns}
        />
      </Space>

      <Modal
        title={editingCoupon?.couponId
          ? t('manager.coupons.editTitle', 'Edit coupon')
          : t('manager.coupons.createTitle', 'Create coupon')}
        open={Boolean(editingCoupon)}
        confirmLoading={saving}
        onOk={save}
        onCancel={() => setEditingCoupon(null)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label={t('manager.coupons.name', 'Name')} rules={[{ required: true }]}>
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="discountType" label={t('manager.coupons.discountType', 'Discount type')} rules={[{ required: true }]}>
            <Select options={[
              { value: 'FIXED', label: t('manager.coupons.fixedAmount', 'Fixed CNY amount') },
              { value: 'PERCENTAGE', label: t('manager.coupons.percentage', 'Percentage') },
            ]} />
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(previous, current) => previous.discountType !== current.discountType}>
            {({ getFieldValue }) => (
              <Form.Item
                name="discountValue"
                label={getFieldValue('discountType') === 'PERCENTAGE'
                  ? t('manager.coupons.percentageInput', 'Percentage (0 to 100)')
                  : t('manager.coupons.amountInput', 'Discount amount (CNY)')}
                rules={[{ required: true }]}
              >
                <InputNumber min={0.01} max={getFieldValue('discountType') === 'PERCENTAGE' ? 100 : undefined} style={{ width: '100%' }} />
              </Form.Item>
            )}
          </Form.Item>
          <Form.Item name="minimumSpend" label={t('manager.coupons.minimumSpendInput', 'Minimum spend (CNY)')}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="validity" label={t('manager.coupons.validityPeriod', 'Validity period')}>
            <RangePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="totalUsageLimit" label={t('manager.coupons.totalUsageLimit', 'Total usage limit')}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="perUserUsageLimit" label={t('manager.coupons.perUserUsageLimit', 'Per-user usage limit')}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="enabled" label={t('manager.coupons.enabled', 'Enabled')} valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
