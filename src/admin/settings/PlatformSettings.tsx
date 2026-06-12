import { useCallback, useEffect, useState } from 'react';
import { Button, Card, Form, InputNumber, Space, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { createPlatformCoupon, fetchPlatformCoupons, updatePlatformCoupon } from '../../api/coupons';
import { fetchCommissionRate, updateCommissionRate } from '../../api/settings';
import AdminSurface from '../../components/ui/AdminSurface';
import CouponTable from '../coupons/CouponTable';

interface CommissionFormValues {
  commissionRate: number;
}

interface ApiError {
  response?: {
    data?: {
      message?: string;
    } | string;
  };
}

const getErrorMessage = (error: unknown, fallback: string) => {
  const data = (error as ApiError).response?.data;
  if (typeof data === 'string') return data;
  return data?.message || fallback;
};

export default function PlatformSettings() {
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<CommissionFormValues>();

  const loadCommissionRate = useCallback(async () => {
    try {
      const { commissionRate } = await fetchCommissionRate();
      form.setFieldsValue({ commissionRate: Number(commissionRate || 0) * 100 });
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.platformSettings.loadError', 'Commission rate could not be loaded')));
    }
  }, [form, t]);

  useEffect(() => {
    loadCommissionRate();
  }, [loadCommissionRate]);

  const saveCommissionRate = async () => {
    const { commissionRate } = await form.validateFields();
    setSaving(true);
    try {
      await updateCommissionRate(Number(commissionRate) / 100);
      message.success(t('manager.platformSettings.saved', 'Commission rate saved'));
      await loadCommissionRate();
    } catch (error) {
      message.error(getErrorMessage(error, t('manager.platformSettings.saveError', 'Commission rate could not be saved')));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminSurface
      eyebrow={t('manager.platformSettings.eyebrow', 'Platform')}
      title={t('manager.platformSettings.title', 'Checkout settings')}
      subtitle={t(
        'manager.platformSettings.subtitle',
        'Control the global commission rate and platform-funded coupons. Production payment reconciliation will use these persisted values.',
      )}
      actions={null}
    >
      <Space direction="vertical" size={24} style={{ width: '100%' }}>
        <Card title={t('manager.platformSettings.commissionTitle', 'Commission rate')}>
          <Form form={form} layout="inline">
            <Form.Item
              name="commissionRate"
              label={t('manager.platformSettings.commissionLabel', 'Commission (%)')}
              rules={[{ required: true, type: 'number', min: 0, max: 30 }]}
            >
              <InputNumber min={0} max={30} step={0.5} />
            </Form.Item>
            <Button type="primary" loading={saving} onClick={saveCommissionRate}>
              {t('manager.platformSettings.saveCommission', 'Save commission')}
            </Button>
          </Form>
        </Card>

        <Card title={t('manager.platformSettings.platformCoupons', 'Platform coupons')}>
          <CouponTable
            loadCoupons={fetchPlatformCoupons}
            createCoupon={createPlatformCoupon}
            updateCoupon={updatePlatformCoupon}
          />
        </Card>
      </Space>
    </AdminSurface>
  );
}
