import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Alert, Button, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { acceptDeliveryInvitation } from '../../api/auth';
import { getApiErrorMessage } from '../../api/errors';
import type { DeliveryInvitationAcceptPayload } from '../../api/session';
import AuthPageShell from './AuthPageShell';

type DeliveryInvitationField = keyof DeliveryInvitationAcceptPayload;

export default function DeliveryInvitation() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState<DeliveryInvitationAcceptPayload>({ password: '', phoneNumber: '', address: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const token = searchParams.get('token') || '';

  const update = (field: DeliveryInvitationField) => (event: ChangeEvent<HTMLInputElement>) => (
    setForm((current) => ({ ...current, [field]: event.target.value }))
  );
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) {
      setError(t('auth.invalidLink', 'This link is invalid or incomplete.'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      await acceptDeliveryInvitation(token, form);
      navigate('/login', { replace: true });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, t('auth.requestFailed', 'Request could not be completed.')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageShell
      eyebrow={t('auth.deliveryInvitation.eyebrow', 'Delivery team')}
      title={t('auth.deliveryInvitation.title', 'Accept your invitation')}
      subtitle={t('auth.deliveryInvitation.subtitle', 'Create your delivery account. Tracking access is activated only after this invitation is accepted.')}
    >
      <Stack component="form" spacing={2} onSubmit={submit}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField required type="password" label={t('login.password', 'Password')} value={form.password} onChange={update('password')} />
        <TextField label={t('auth.phoneNumber', 'Phone number')} value={form.phoneNumber} onChange={update('phoneNumber')} />
        <TextField label={t('auth.address', 'Address')} value={form.address} onChange={update('address')} />
        <Button type="submit" variant="contained" disabled={loading || !token}>{t('auth.deliveryInvitation.submit', 'Create delivery account')}</Button>
      </Stack>
    </AuthPageShell>
  );
}
