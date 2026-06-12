import { useState } from 'react';
import { Alert, Button, Form, Input, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { inviteDeliveryPerson } from '../../api/auth';
import { getApiErrorMessage } from '../../api/errors';
import type { DeliveryInvitationRequestPayload } from '../../api/session';
import AdminSurface from '../../components/ui/AdminSurface';

export default function DeliveryInvitations() {
  const [form] = Form.useForm<DeliveryInvitationRequestPayload>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { t } = useTranslation();

  const submit = async (values: DeliveryInvitationRequestPayload) => {
    setSaving(true);
    setError('');
    try {
      await inviteDeliveryPerson({
        email: values.email.trim(),
        firstName: values.firstName?.trim() || undefined,
        lastName: values.lastName?.trim() || undefined,
      });
      message.success(t('manager.delivery.invitation.sent', 'Delivery invitation sent'));
      form.resetFields();
    } catch (requestError) {
      const errorMessage = getApiErrorMessage(
        requestError,
        t('manager.delivery.invitation.error', 'Delivery invitation could not be sent'),
      );
      setError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminSurface
      eyebrow={t('manager.delivery.title', 'Delivery')}
      title={t('manager.delivery.invitation.title', 'Invite delivery person')}
      subtitle={t('manager.delivery.invitation.subtitle', 'Delivery accounts can only be created from an administrator invitation. The recipient receives a time-limited acceptance link.')}
      actions={null}
    >
      {error && (
        <Alert
          type="error"
          showIcon
          style={{ maxWidth: 620, marginBottom: 16 }}
          message={error}
        />
      )}

      <Form<DeliveryInvitationRequestPayload> form={form} layout="vertical" onFinish={submit} style={{ maxWidth: 620 }}>
        <Form.Item name="email" label={t('manager.delivery.invitation.email', 'Email')} rules={[{ required: true, type: 'email' }]}>
          <Input autoComplete="email" />
        </Form.Item>
        <Form.Item name="firstName" label={t('manager.delivery.invitation.firstName', 'First name')}>
          <Input autoComplete="given-name" />
        </Form.Item>
        <Form.Item name="lastName" label={t('manager.delivery.invitation.lastName', 'Last name')}>
          <Input autoComplete="family-name" />
        </Form.Item>
        <Button htmlType="submit" type="primary" loading={saving}>{t('manager.delivery.invitation.submit', 'Send invitation')}</Button>
      </Form>
    </AdminSurface>
  );
}
