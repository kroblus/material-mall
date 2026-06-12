import { useEffect, useState } from 'react';
import { Alert, Button, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { verifyEmail } from '../../api/auth';
import { getApiErrorMessage } from '../../api/errors';
import AuthPageShell from './AuthPageShell';

interface VerifyEmailState {
  loading: boolean;
  error: string;
}

export default function VerifyEmail() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [state, setState] = useState<VerifyEmailState>({ loading: true, error: '' });
  const token = searchParams.get('token') || '';

  useEffect(() => {
    if (!token) {
      setState({ loading: false, error: t('auth.invalidLink', 'This link is invalid or incomplete.') });
      return;
    }
    verifyEmail(token)
      .then(() => setState({ loading: false, error: '' }))
      .catch((error) => setState({
        loading: false,
        error: getApiErrorMessage(error, t('auth.invalidLink', 'This link is invalid or incomplete.')),
      }));
  }, [t, token]);

  return (
    <AuthPageShell
      eyebrow={t('auth.accountSecurity', 'Account security')}
      title={t('auth.verifyEmail.title', 'Verify your email')}
      subtitle={t('auth.verifyEmail.subtitle', 'Email verification protects checkout and account recovery.')}
    >
      <Stack spacing={2}>
        {state.loading && <Alert severity="info">{t('auth.verifying', 'Verifying your link...')}</Alert>}
        {!state.loading && state.error && <Alert severity="error">{state.error}</Alert>}
        {!state.loading && !state.error && <Alert severity="success">{t('auth.verifyEmail.success', 'Your email is verified.')}</Alert>}
        <Button variant="contained" onClick={() => navigate('/login')}>{t('auth.backToLogin', 'Back to sign in')}</Button>
      </Stack>
    </AuthPageShell>
  );
}
