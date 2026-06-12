import { useState } from 'react';
import type { FormEvent } from 'react';
import { Alert, Button, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { requestPasswordReset } from '../../api/auth';
import { getApiErrorMessage } from '../../api/errors';
import AuthPageShell from './AuthPageShell';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, t('auth.requestFailed', 'Request could not be completed.')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageShell
      eyebrow={t('auth.accountSecurity', 'Account security')}
      title={t('auth.forgotPassword.title', 'Reset your password')}
      subtitle={t('auth.forgotPassword.subtitle', 'Enter your email address. If it belongs to an account, a reset link will be sent.')}
    >
      <Stack component="form" spacing={2} onSubmit={submit}>
        {sent && <Alert severity="success">{t('auth.forgotPassword.sent', 'Check your inbox for the next step.')}</Alert>}
        {error && <Alert severity="error">{error}</Alert>}
        <TextField required type="email" label={t('login.emailAddress', 'Email address')} value={email} onChange={(event) => setEmail(event.target.value)} />
        <Button type="submit" variant="contained" disabled={loading}>{t('auth.sendLink', 'Send link')}</Button>
      </Stack>
    </AuthPageShell>
  );
}
