import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Form, Input, Spin, Tag, message } from 'antd';
import { Box, Stack, Typography } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import type { Merchant, MerchantPayload } from '../../api/catalog';
import { getApiErrorMessage } from '../../api/errors';
import { fetchMerchantByUser, updateMerchant } from '../../api/merchants';
import type { SessionUser, UserRole } from '../../api/session';
import AdminSurface from '../../components/ui/AdminSurface';
import AdminFormLayout, { AdminDetailRow, AdminFormSection, AdminSideCard } from '../../components/ui/AdminFormLayout';
import { setUser } from '../../redux/reducers/userSlice';

const statusColor: Record<string, string> = {
  Pending: 'gold',
  Approved: 'green',
  Rejected: 'red',
};

interface MerchantProfileState {
  user: {
    role: UserRole | '';
    user: SessionUser;
  };
}

interface MerchantProfileFormValues {
  shopName: string;
  shopPhone: string;
  shopDescription: string;
}

const formatDateTime = (value?: string | null, language?: string): string => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';

  return new Intl.DateTimeFormat(language || undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export default function MerchantProfile() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { t, i18n } = useTranslation();
  const { role, user } = useSelector((state: MerchantProfileState) => state.user);
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [form] = Form.useForm<MerchantProfileFormValues>();
  const watchedShopName = Form.useWatch('shopName', form);
  const watchedShopPhone = Form.useWatch('shopPhone', form);
  const watchedShopDescription = Form.useWatch('shopDescription', form);

  const loadMerchant = useCallback(async () => {
    if (!user?.userId) {
      setLoadError(t('manager.shopProfilePage.missingUser', 'Current user could not be identified.'));
      return;
    }

    setLoading(true);
    setLoadError('');
    try {
      const nextMerchant = await fetchMerchantByUser(user.userId);
      setMerchant(nextMerchant);
      form.setFieldsValue({
        shopName: nextMerchant.shopName || '',
        shopPhone: nextMerchant.shopPhone || '',
        shopDescription: nextMerchant.shopDescription || '',
      });
    } catch (error) {
      const errorMessage = getApiErrorMessage(
        error,
        t('manager.shopProfilePage.loadError', 'Merchant profile could not be loaded'),
      );
      setLoadError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [form, t, user?.userId]);

  useEffect(() => {
    void loadMerchant();
  }, [loadMerchant]);

  const handleSave = async (values: MerchantProfileFormValues) => {
    setSubmitError('');
    if (!merchant?.merchantId) {
      const errorMessage = t('manager.shopProfilePage.missingProfile', 'Merchant profile could not be found.');
      setSubmitError(errorMessage);
      message.error(errorMessage);
      return;
    }
    if (!user?.userId) {
      const errorMessage = t('manager.shopProfilePage.missingUser', 'Current user could not be identified.');
      setSubmitError(errorMessage);
      message.error(errorMessage);
      return;
    }

    const payload: MerchantPayload = {
      shopName: values.shopName,
      shopPhone: values.shopPhone,
      shopDescription: values.shopDescription,
      shopStatus: 'Pending',
      submittedAt: new Date().toISOString(),
      reviewedAt: null,
      reviewNote: null,
      paymentOnboardingStatus: merchant.paymentOnboardingStatus || 'NOT_STARTED',
      wechatSubMerchantId: merchant.wechatSubMerchantId || null,
      user: user.userId,
    };

    setSaving(true);
    try {
      await updateMerchant(merchant.merchantId, payload);
      message.success(t('manager.shopProfilePage.success', 'Shop profile submitted for review'));
      dispatch(setUser({
        role,
        user: {
          ...user,
          shopName: values.shopName,
          shopStatus: 'Pending',
          reviewNote: '',
        },
      }));
      await loadMerchant();
    } catch (error) {
      const errorMessage = getApiErrorMessage(
        error,
        t('manager.shopProfilePage.error', 'Shop profile could not be submitted'),
      );
      setSubmitError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const currentStatus = merchant?.shopStatus || 'Pending';
  const statusText = t(`manager.shopProfilePage.status.${currentStatus}`, currentStatus);
  const previewShopName = watchedShopName || merchant?.shopName || t('manager.shopProfilePage.preview.emptyName', 'Unnamed shop');
  const previewShopPhone = watchedShopPhone || merchant?.shopPhone || '-';
  const previewDescription = watchedShopDescription || merchant?.shopDescription || t('manager.shopProfilePage.preview.emptyDescription', 'Shop description will appear here.');
  const storefrontDisabled = !merchant?.merchantId || currentStatus !== 'Approved';

  return (
    <AdminSurface
      eyebrow={t('manager.shopProfilePage.eyebrow', 'Shop')}
      title={t('manager.shopProfilePage.title', 'Shop Profile')}
      subtitle={t('manager.shopProfilePage.subtitle', 'Keep your store identity, contact details, and description ready for review.')}
      actions={null}
    >
      {(loadError || submitError) && (
        <Alert
          type={submitError ? 'error' : 'warning'}
          showIcon
          style={{ marginBottom: 16 }}
          message={submitError || loadError}
        />
      )}

      {loading && !merchant ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <Spin />
        </Box>
      ) : (
        <AdminFormLayout
          sidebar={(
            <>
              <AdminSideCard
                title={t('manager.shopProfilePage.statusTitle', 'Review Status')}
                subtitle={t('manager.shopProfilePage.statusSubtitle', 'Administrator approval controls product publishing.')}
              >
                <Stack spacing={1.5}>
                  <Box>
                    <Tag color={statusColor[currentStatus] || 'default'}>{statusText}</Tag>
                  </Box>
                  <Box>
                    <AdminDetailRow label={t('manager.shopProfilePage.submitted', 'Submitted')} value={formatDateTime(merchant?.submittedAt, i18n.language)} />
                    <AdminDetailRow label={t('manager.shopProfilePage.reviewed', 'Reviewed')} value={formatDateTime(merchant?.reviewedAt, i18n.language)} />
                    <AdminDetailRow label={t('manager.shopProfilePage.reason', 'Reason')} value={merchant?.reviewNote || '-'} />
                  </Box>
                  <Alert
                    type={currentStatus === 'Approved' ? 'success' : currentStatus === 'Rejected' ? 'error' : 'warning'}
                    showIcon
                    message={currentStatus === 'Approved'
                      ? t('manager.shopProfilePage.approvedMessage', 'Storefront is active')
                      : t('manager.shopProfilePage.pendingMessage', 'Review is required')}
                    description={currentStatus === 'Rejected'
                      ? (merchant?.reviewNote || t('manager.shopProfilePage.rejectedDescription', 'Update the profile and submit it again.'))
                      : currentStatus === 'Approved'
                        ? t('manager.shopProfilePage.approvedDescription', 'Approved shops can submit products for review.')
                        : t('manager.shopProfilePage.pendingDescription', 'The shop is waiting for administrator review.')}
                  />
                </Stack>
              </AdminSideCard>

              <AdminSideCard
                title={t('manager.shopProfilePage.preview.title', 'Storefront Preview')}
                subtitle={t('manager.shopProfilePage.preview.subtitle', 'How the shop identity reads before customers enter the storefront.')}
              >
                <Stack spacing={1.5}>
                  <Box
                    sx={{
                      minHeight: 132,
                      p: 2,
                      borderRadius: '8px',
                      color: '#fffaf0',
                      backgroundColor: '#1f4840',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: '0.08em' }}>
                      {t('manager.shopProfilePage.preview.badge', 'Merchant Store')}
                    </Typography>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: 0, overflowWrap: 'anywhere' }}>
                        {previewShopName}
                      </Typography>
                      <Typography variant="body2" sx={{ opacity: 0.82, overflowWrap: 'anywhere' }}>
                        {previewShopPhone}
                      </Typography>
                    </Box>
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, overflowWrap: 'anywhere' }}>
                    {previewDescription}
                  </Typography>
                  <Button
                    block
                    disabled={storefrontDisabled}
                    onClick={() => {
                      if (merchant?.merchantId) {
                        navigate(`/merchant/${merchant.merchantId}`);
                      }
                    }}
                  >
                    {t('manager.shopProfilePage.viewStorefront', 'View Storefront')}
                  </Button>
                </Stack>
              </AdminSideCard>
            </>
          )}
        >
          <Form<MerchantProfileFormValues> form={form} layout="vertical" onFinish={handleSave}>
            <AdminFormSection
              title={t('manager.shopProfilePage.identityTitle', 'Store Identity')}
              subtitle={t('manager.shopProfilePage.identitySubtitle', 'These details appear in management tools and the public storefront.')}
            >
              <Form.Item
                name="shopName"
                label={t('manager.shopProfilePage.shopName', 'Shop Name')}
                rules={[{ required: true, message: t('manager.shopProfilePage.validation.shopName', 'Shop name is required') }]}
              >
                <Input autoComplete="organization" />
              </Form.Item>
              <Form.Item
                name="shopPhone"
                label={t('manager.shopProfilePage.shopPhone', 'Shop Phone')}
                rules={[{ required: true, message: t('manager.shopProfilePage.validation.shopPhone', 'Shop phone is required') }]}
              >
                <Input type="tel" autoComplete="tel" />
              </Form.Item>
              <Form.Item
                name="shopDescription"
                label={t('manager.shopProfilePage.shopDescription', 'Shop Description')}
                rules={[{ required: true, message: t('manager.shopProfilePage.validation.shopDescription', 'Shop description is required') }]}
              >
                <Input.TextArea rows={6} autoComplete="off" />
              </Form.Item>
            </AdminFormSection>

            <AdminFormSection
              title={t('manager.shopProfilePage.reviewTitle', 'Review Submission')}
              subtitle={t('manager.shopProfilePage.reviewSubtitle', 'Submitting changes sends the shop back to administrator review.')}
            >
              <Alert
                type="info"
                showIcon
                message={t('manager.shopProfilePage.resubmitTitle', 'Changes reset the review status')}
                description={t('manager.shopProfilePage.resubmitDescription', 'After you save, the shop status becomes Pending until an administrator reviews it again.')}
              />
            </AdminFormSection>

            <Box
              sx={{
                display: 'flex',
                justifyContent: { xs: 'stretch', sm: 'flex-end' },
                pt: { xs: 2, md: 3 },
                '& .ant-btn': {
                  width: { xs: '100%', sm: 'auto' },
                  minWidth: { sm: 184 },
                  height: 40,
                },
              }}
            >
              <Button type="primary" htmlType="submit" loading={saving}>
                {t('manager.shopProfilePage.submit', 'Submit for Review')}
              </Button>
            </Box>
          </Form>
        </AdminFormLayout>
      )}
    </AdminSurface>
  );
}
