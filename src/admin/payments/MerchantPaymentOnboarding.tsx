import { useCallback, useEffect, useMemo, useState } from 'react';
import { ReloadOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Col, Empty, Row, Space, Spin, Typography, message } from 'antd';
import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { Merchant } from '../../api/catalog';
import { getApiErrorMessage } from '../../api/errors';
import { fetchMerchantPaymentOnboarding } from '../../api/merchants';
import AdminSurface from '../../components/ui/AdminSurface';
import PaymentOnboardingStatusTag, {
  isMerchantCheckoutEnabled,
  normalizePaymentOnboardingStatus,
} from './PaymentOnboardingStatusTag';

const { Paragraph, Text } = Typography;

export default function MerchantPaymentOnboarding() {
  const { t } = useTranslation();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const loadOnboarding = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setMerchant(await fetchMerchantPaymentOnboarding());
    } catch (error) {
      const errorMessage = getApiErrorMessage(
        error,
        t('manager.paymentOnboarding.loadError', 'Payment onboarding status could not be loaded'),
      );
      setLoadError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadOnboarding();
  }, [loadOnboarding]);

  const checkoutEnabled = useMemo(() => (
    isMerchantCheckoutEnabled(merchant?.paymentOnboardingStatus, merchant?.wechatSubMerchantId)
  ), [merchant?.paymentOnboardingStatus, merchant?.wechatSubMerchantId]);

  const normalizedStatus = normalizePaymentOnboardingStatus(merchant?.paymentOnboardingStatus);
  const subMerchantId = merchant?.wechatSubMerchantId?.trim();

  return (
    <AdminSurface
      eyebrow={t('manager.paymentOnboarding.eyebrow', 'Payments')}
      title={t('manager.paymentOnboarding.title', 'WeChat Pay onboarding')}
      subtitle={t(
        'manager.paymentOnboarding.subtitle',
        'Track whether your store can accept checkout through the WeChat Pay platform model.',
      )}
      actions={(
        <Button icon={<ReloadOutlined />} onClick={loadOnboarding} loading={loading}>
          {t('manager.paymentOnboarding.refresh', 'Refresh')}
        </Button>
      )}
    >
      {loadError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message={loadError}
        />
      )}

      {loading && !merchant ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <Spin />
        </Box>
      ) : merchant ? (
        <Space direction="vertical" size={20} style={{ width: '100%' }}>
          <Alert
            showIcon
            type={checkoutEnabled ? 'success' : 'warning'}
            message={checkoutEnabled
              ? t('manager.paymentOnboarding.enabledMessage', 'Checkout is enabled')
              : t('manager.paymentOnboarding.disabledMessage', 'Checkout is disabled')}
            description={checkoutEnabled
              ? t(
                'manager.paymentOnboarding.enabledDescription',
                'Your products can be purchased through WeChat Pay checkout.',
              )
              : t(
                'manager.paymentOnboarding.disabledDescription',
                'Products can stay visible, but shoppers cannot check out items from this merchant until onboarding is complete.',
              )}
          />

          <Row gutter={[16, 16]}>
            <Col xs={24} md={8}>
              <Card title={t('manager.paymentOnboarding.statusTitle', 'Onboarding status')}>
                <PaymentOnboardingStatusTag status={normalizedStatus} />
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card title={t('manager.paymentOnboarding.checkoutTitle', 'Checkout availability')}>
                <Text strong type={checkoutEnabled ? 'success' : 'warning'}>
                  {checkoutEnabled
                    ? t('manager.paymentOnboarding.checkoutEnabled', 'Checkout enabled')
                    : t('manager.paymentOnboarding.checkoutDisabled', 'Checkout disabled')}
                </Text>
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card title={t('manager.paymentOnboarding.subMerchantTitle', 'Sub-merchant ID')}>
                <Text strong>{subMerchantId || t('manager.paymentOnboarding.missingSubMerchantId', 'No sub-merchant ID')}</Text>
              </Card>
            </Col>
          </Row>

          <Card title={t('manager.paymentOnboarding.controlsTitle', 'What this controls')}>
            <Paragraph style={{ marginBottom: 0 }}>
              {t(
                'manager.paymentOnboarding.controlsBody',
                'The storefront can still display approved products while onboarding is pending, but checkout blocks merchant groups that do not have completed WeChat Pay onboarding and a secondary merchant ID.',
              )}
            </Paragraph>
          </Card>
        </Space>
      ) : (
        <Empty description={t('manager.paymentOnboarding.empty', 'No merchant onboarding record found.')} />
      )}
    </AdminSurface>
  );
}
