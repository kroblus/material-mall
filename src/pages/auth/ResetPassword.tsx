import { useState } from 'react';
import type { FormEvent } from 'react';
import { Alert, Button, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../../api/auth';
import { getApiErrorMessage } from '../../api/errors';
import AuthPageShell from './AuthPageShell';

export default function ResetPassword() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const token = searchParams.get('token') || '';

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) {
      setError(t('auth.invalidLink', 'This link is invalid or incomplete.'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.passwordMismatch', 'Passwords do not match.'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      await resetPassword(token, password);
      navigate('/login', { replace: true });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, t('auth.requestFailed', 'Request could not be completed.')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageShell
      eyebrow={t('auth.accountSecurity', 'Account security')}
      title={t('auth.resetPassword.title', 'Choose a new password')}
      subtitle={t('auth.resetPassword.subtitle', 'Use at least eight characters and keep it unique to this account.')}
    >
      <Stack component="form" spacing={2} onSubmit={submit}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField required type="password" label={t('login.password', 'Password')} value={password} onChange={(event) => setPassword(event.target.value)} />
        <TextField required type="password" label={t('auth.confirmPassword', 'Confirm password')} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
        <Button type="submit" variant="contained" disabled={loading || !token}>{t('auth.resetPassword.submit', 'Update password')}</Button>
      </Stack>
    </AuthPageShell>
  );
}
