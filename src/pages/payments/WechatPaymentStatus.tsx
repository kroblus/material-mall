import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import PhoneIphoneRoundedIcon from '@mui/icons-material/PhoneIphoneRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import { useDispatch } from 'react-redux';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cancelWechatPayment, completeDemoWechatPayment, fetchWechatPayment } from '../../api/payments';
import type { PaymentAttempt } from '../../api/commerce';
import Footer from '../../components/Footer';
import Nav from '../Nav';
import PageShell from '../../components/ui/PageShell';
import SectionHeader from '../../components/ui/SectionHeader';
import { clearCartState } from '../../redux/reducers/cartSlice';
import { formatCurrency } from '../../shared/lib/formatCurrency';
import {
  formatWechatPaymentCountdown,
  getWechatPaymentRemainingSeconds,
  isPaidWechatPayment,
  isPendingWechatPayment,
  isDemoWechatCheckoutUrl,
  isSafeWechatCheckoutUrl,
} from '../../shared/lib/wechatPayment';

const POLL_INTERVAL_MS = 3000;

interface WechatPaymentLocationState {
  paymentAttempt?: PaymentAttempt;
}

interface RefreshOptions {
  quiet?: boolean;
}

interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

type QrCodeModule = typeof import('qrcode') & {
  default?: {
    toDataURL?: typeof import('qrcode')['toDataURL'];
  };
};

const getErrorMessage = (error: unknown, fallback: string) => {
  const apiError = error as ApiError;
  return apiError.response?.data?.message || fallback;
};

export default function WechatPaymentStatus() {
  const { paymentReference } = useParams<{ paymentReference: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const initialAttempt = (location.state as WechatPaymentLocationState | null)?.paymentAttempt;
  const [attempt, setAttempt] = useState<PaymentAttempt | null>(initialAttempt || null);
  const [loading, setLoading] = useState(!initialAttempt);
  const [pollError, setPollError] = useState('');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [cancelling, setCancelling] = useState(false);
  const [completingDemoPayment, setCompletingDemoPayment] = useState(false);

  const refreshAttempt = useCallback(async ({ quiet = false }: RefreshOptions = {}) => {
    if (!paymentReference) return;
    if (!quiet) setLoading(true);
    try {
      const nextAttempt = await fetchWechatPayment(paymentReference);
      setAttempt(nextAttempt);
      setPollError('');
    } catch (error) {
      setPollError(getErrorMessage(error, t('checkout.wechat.pollError')));
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [paymentReference, t]);

  useEffect(() => {
    refreshAttempt();
  }, [refreshAttempt]);

  useEffect(() => {
    if (!isPendingWechatPayment(attempt?.status)) return undefined;
    const intervalId = window.setInterval(() => refreshAttempt({ quiet: true }), POLL_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [attempt?.status, refreshAttempt]);

  useEffect(() => {
    if (!isPendingWechatPayment(attempt?.status)) return undefined;
    const intervalId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(intervalId);
  }, [attempt?.status]);

  useEffect(() => {
    let cancelled = false;
    const checkoutUrl = attempt?.checkoutUrl;
    if (attempt?.channel !== 'NATIVE' || !checkoutUrl || !isPendingWechatPayment(attempt.status)) {
      setQrCodeDataUrl('');
      return undefined;
    }
    import('qrcode')
      .then((module) => {
        const qrcode = module as QrCodeModule;
        const toDataURL = qrcode.toDataURL || qrcode.default?.toDataURL;
        if (!toDataURL) throw new Error('QR code renderer missing');
        return toDataURL(checkoutUrl, {
          margin: 1,
          width: 280,
        });
      })
      .then((dataUrl) => {
        if (!cancelled) setQrCodeDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setPollError(t('checkout.wechat.qrError'));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt?.channel, attempt?.checkoutUrl, attempt?.status, t]);

  const remainingSeconds = getWechatPaymentRemainingSeconds(attempt?.expiresAt, now);
  const pending = isPendingWechatPayment(attempt?.status);
  const paid = isPaidWechatPayment(attempt?.status);
  const demoPayment = isDemoWechatCheckoutUrl(attempt?.checkoutUrl);
  const cancelled = attempt?.status === 'CANCELLED';
  const expired = attempt?.status === 'EXPIRED' || (pending && remainingSeconds === 0);
  const statusLabel = useMemo(() => {
    if (paid) return t('checkout.wechat.statusPaid');
    if (cancelled) return t('checkout.wechat.statusCancelled');
    if (expired) return t('checkout.wechat.statusExpired');
    if (pending) return t('checkout.wechat.statusPending');
    return attempt?.status || t('checkout.wechat.statusLoading');
  }, [attempt?.status, cancelled, expired, paid, pending, t]);

  useEffect(() => {
    if (paid) dispatch(clearCartState());
  }, [dispatch, paid]);

  const continueH5Payment = () => {
    const checkoutUrl = attempt?.checkoutUrl;
    if (!isSafeWechatCheckoutUrl(checkoutUrl)) {
      setPollError(t('checkout.wechat.invalidCheckoutUrl'));
      return;
    }
    window.location.assign(checkoutUrl);
  };

  const cancelPayment = async () => {
    if (!paymentReference) return;
    setCancelling(true);
    try {
      const nextAttempt = await cancelWechatPayment(paymentReference);
      setAttempt(nextAttempt);
      setPollError('');
    } catch (error) {
      setPollError(getErrorMessage(error, t('checkout.wechat.cancelError')));
    } finally {
      setCancelling(false);
    }
  };

  const completeDemoPayment = async () => {
    if (!paymentReference) return;
    setCompletingDemoPayment(true);
    try {
      const nextAttempt = await completeDemoWechatPayment(paymentReference);
      setAttempt(nextAttempt);
      setPollError('');
    } catch (error) {
      setPollError(getErrorMessage(error, t('checkout.wechat.demoCompleteError')));
    } finally {
      setCompletingDemoPayment(false);
    }
  };

  return (
    <PageShell>
      <Nav setProducts={undefined} />
      <Container maxWidth="md" sx={{ py: { xs: 3, md: 6 } }}>
        <SectionHeader
          eyebrow={t('checkout.wechat.eyebrow')}
          title={t('checkout.wechat.statusTitle')}
          titleComponent="h1"
          subtitle={t('checkout.wechat.statusSubtitle')}
          action={null}
        />
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, md: 4 },
            borderRadius: '8px',
            border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
            background: alpha(theme.palette.background.paper, 0.8),
          }}
        >
          {pollError ? <Alert severity="error" sx={{ mb: 2 }}>{pollError}</Alert> : null}
          {loading && !attempt ? (
            <Stack alignItems="center" spacing={2} sx={{ py: 7 }}>
              <CircularProgress />
              <Typography>{t('checkout.wechat.loading')}</Typography>
            </Stack>
          ) : (
            <Stack spacing={3} alignItems="center" textAlign="center">
              <Avatar
                sx={{
                  width: 72,
                  height: 72,
                  bgcolor: alpha(paid ? theme.palette.success.main : cancelled || expired ? theme.palette.error.main : theme.palette.primary.main, 0.12),
                  color: paid ? 'success.main' : cancelled || expired ? 'error.main' : 'primary.main',
                }}
              >
                {paid ? <CheckCircleRoundedIcon fontSize="large" /> : expired
                  ? <ErrorOutlineRoundedIcon fontSize="large" />
                  : <ScheduleRoundedIcon fontSize="large" />}
              </Avatar>
              <Box>
                <Chip color={paid ? 'success' : cancelled || expired ? 'error' : 'primary'} label={statusLabel} sx={{ mb: 1.5 }} />
                <Typography variant="h3">{formatCurrency(Number(attempt?.amount || 0), i18n.language)}</Typography>
                <Typography color="text.secondary" sx={{ mt: 1 }}>
                  {t('checkout.wechat.reference')}: {attempt?.paymentReference || paymentReference}
                </Typography>
              </Box>

              {pending && !expired && attempt?.channel === 'NATIVE' ? (
                <Stack spacing={1.5} alignItems="center">
                  {qrCodeDataUrl ? (
                    <Box
                      component="img"
                      src={qrCodeDataUrl}
                      alt={t('checkout.wechat.qrAlt')}
                      sx={{ width: 280, maxWidth: '100%', borderRadius: '8px' }}
                    />
                  ) : <CircularProgress size={32} />}
                  <Typography color="text.secondary">{t('checkout.wechat.nativeInstruction')}</Typography>
                </Stack>
              ) : null}

              {pending && !expired && demoPayment ? (
                <Stack spacing={1.5} alignItems="center" sx={{ width: '100%' }}>
                  <Alert severity="warning" sx={{ maxWidth: 560, textAlign: 'left' }}>
                    {t('checkout.wechat.demoModeNotice')}
                  </Alert>
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<CheckCircleRoundedIcon />}
                    disabled={completingDemoPayment}
                    onClick={completeDemoPayment}
                  >
                    {completingDemoPayment
                      ? t('checkout.wechat.demoCompleting')
                      : t('checkout.wechat.completeDemoPayment')}
                  </Button>
                </Stack>
              ) : null}

              {pending && !expired && attempt?.channel === 'H5' ? (
                <Stack spacing={1.5} alignItems="center">
                  <PhoneIphoneRoundedIcon color="primary" sx={{ fontSize: 64 }} />
                  <Typography color="text.secondary">{t('checkout.wechat.h5Instruction')}</Typography>
                  <Button variant="contained" onClick={continueH5Payment}>
                    {t('checkout.wechat.continueH5')}
                  </Button>
                </Stack>
              ) : null}

              {pending && !expired ? (
                <Typography color="text.secondary">
                  {t('checkout.wechat.expiresIn', {
                    countdown: formatWechatPaymentCountdown(remainingSeconds),
                  })}
                </Typography>
              ) : null}

              {paid ? (
                <Button variant="contained" onClick={() => navigate('/order')}>
                  {t('checkout.goToOrders')}
                </Button>
              ) : (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <Button startIcon={<RefreshRoundedIcon />} variant="outlined" onClick={() => refreshAttempt()}>
                    {t('checkout.wechat.refreshStatus')}
                  </Button>
                  {pending && !expired ? (
                    <Button color="error" variant="outlined" disabled={cancelling} onClick={cancelPayment}>
                      {cancelling ? t('checkout.wechat.cancelling') : t('checkout.wechat.cancelPayment')}
                    </Button>
                  ) : null}
                  <Button variant="text" onClick={() => navigate('/cart')}>
                    {t('checkout.backToCart')}
                  </Button>
                </Stack>
              )}
            </Stack>
          )}
        </Paper>
      </Container>
      <Footer />
    </PageShell>
  );
}
