import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Container,
  Divider,
  Grid,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import { useTranslation } from 'react-i18next';
import { fetchCart } from '../../api/cart';
import { createWechatPayment } from '../../api/payments';
import type { ApiId, CartItemView, PaymentChannel } from '../../api/commerce';
import type { SessionUser, UserSession } from '../../api/session';
import { setCartItems } from '../../redux/reducers/cartSlice';
import EmptyState from '../../components/ui/EmptyState';
import PageShell from '../../components/ui/PageShell';
import SectionHeader from '../../components/ui/SectionHeader';
import Nav from '../Nav';
import AddressForm from './AddressForm';
import PaymentForm from './PaymentForm';
import Review from './Review';
import { formatCurrency } from '../../shared/lib/formatCurrency';
import type { AddressFormErrors, AddressFormValue, CheckoutStepProps, PaymentFormValue } from './types';

const stepKeys = ['shippingAddress', 'paymentDetails', 'reviewOrder'] as const;
const EMPTY_CART_ITEMS: CartItemView[] = [];
const EMPTY_SELECTED_IDS: ApiId[] = [];
const requiredAddressFields: Array<keyof AddressFormValue> = [
  'firstName',
  'lastName',
  'address1',
  'city',
  'state',
  'zip',
  'country',
];

interface CheckoutLocationState {
  cartItemIds?: ApiId[];
}

interface CheckoutRootState {
  cart: {
    items?: CartItemView[];
  };
  user: UserSession & {
    sessionChecked?: boolean;
  };
}

interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

interface SummaryRowProps {
  label: string;
  value: ReactNode;
}

const initialAddressForm: AddressFormValue = {
  firstName: '',
  lastName: '',
  address1: '',
  address2: '',
  city: '',
  state: '',
  zip: '',
  country: '',
  saveAddress: true,
};

const initialPaymentForm: PaymentFormValue = {
  paymentType: 'wechatNative',
};

const getErrorMessage = (error: unknown, fallback: string) => {
  const apiError = error as ApiError;
  return apiError.response?.data?.message || fallback;
};

const getStepContent = (step: number, props: CheckoutStepProps) => {
  switch (step) {
    case 0:
      return <AddressForm value={props.addressForm} onChange={props.setAddressForm} errors={props.addressErrors} />;
    case 1:
      return <PaymentForm value={props.paymentForm} onChange={props.setPaymentForm} />;
    case 2:
      return <Review {...props} />;
    default:
      return null;
  }
};

export default function Checkout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { user } = useSelector((state: CheckoutRootState) => state.user);
  const rawCartItems = useSelector((state: CheckoutRootState) => state.cart.items);
  const cartItems = rawCartItems || EMPTY_CART_ITEMS;
  const selectedCartItemIds = (
    (location.state as CheckoutLocationState | null)?.cartItemIds || EMPTY_SELECTED_IDS
  );
  const [activeStep, setActiveStep] = useState(0);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [addressErrors, setAddressErrors] = useState<AddressFormErrors>({});
  const [addressForm, setAddressForm] = useState<AddressFormValue>(initialAddressForm);
  const [paymentForm, setPaymentForm] = useState<PaymentFormValue>(initialPaymentForm);

  useEffect(() => {
    if (!user?.userId) {
      navigate('/login');
      return;
    }
    fetchCart()
      .then((cart) => dispatch(setCartItems(cart.items || [])))
      .catch((error) => setCheckoutError(getErrorMessage(error, t('checkout.cartLoadError'))));
  }, [dispatch, navigate, t, user?.userId]);

  useEffect(() => {
    setAddressForm((current) => ({
      ...current,
      firstName: current.firstName || user?.firstName || '',
      lastName: current.lastName || user?.lastName || '',
      address1: current.address1 || user?.address || '',
    }));
  }, [user?.address, user?.firstName, user?.lastName]);

  const checkoutItems = useMemo(() => {
    if (selectedCartItemIds.length === 0) return cartItems;
    const selectedIds = new Set(selectedCartItemIds.map(String));
    return cartItems.filter((item) => selectedIds.has(String(item.cartItemId)));
  }, [cartItems, selectedCartItemIds]);
  const checkoutBlockedItems = useMemo(
    () => checkoutItems.filter((item) => item.merchantCheckoutEnabled !== true),
    [checkoutItems],
  );

  const totalAmount = checkoutItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
    0,
  );
  const formattedTotal = formatCurrency(totalAmount, i18n.language);
  const shippingAddress = [
    addressForm.address1,
    addressForm.address2,
    addressForm.city,
    addressForm.state,
    addressForm.zip,
    addressForm.country,
  ].filter(Boolean).join(', ');
  const paymentSummary = paymentForm.paymentType === 'wechatH5'
    ? t('checkout.wechat.h5Title')
    : t('checkout.wechat.nativeTitle');

  const handleAddressChange = (nextValue: AddressFormValue) => {
    setAddressForm(nextValue);
    if (Object.keys(addressErrors).length > 0) setAddressErrors({});
  };

  const validateAddress = () => {
    const nextErrors = requiredAddressFields.reduce<AddressFormErrors>((errors, field) => {
      if (!String(addressForm[field] || '').trim()) {
        errors[field] = t('checkout.validation.required');
      }
      return errors;
    }, {});
    setAddressErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = async () => {
    if (activeStep === 0 && !validateAddress()) return;
    if (activeStep !== stepKeys.length - 1) {
      setActiveStep((step) => step + 1);
      return;
    }
    if (!user?.userId || checkoutItems.length === 0) return;
    if (checkoutBlockedItems.length > 0) {
      setCheckoutError(t(
        'checkout.wechat.onboardingBlocked',
        'One or more selected items cannot be checked out until the merchant completes WeChat Pay onboarding.'
      ));
      return;
    }

    setCheckoutError('');
    setPlacingOrder(true);
    try {
      const channel: PaymentChannel = paymentForm.paymentType === 'wechatH5' ? 'H5' : 'NATIVE';
      const paymentAttempt = await createWechatPayment({
        channel,
        shippingAddress,
        cartItemIds: checkoutItems.map((item) => item.cartItemId),
      });
      navigate(`/payments/wechat/${paymentAttempt.paymentReference}`, {
        state: { paymentAttempt },
      });
    } catch (error) {
      setCheckoutError(getErrorMessage(error, t('checkout.wechat.createError')));
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleBack = () => setActiveStep((step) => Math.max(0, step - 1));

  const stepProps: CheckoutStepProps = {
    items: checkoutItems,
    totalAmount,
    user: user as SessionUser,
    shippingAddress,
    paymentSummary,
    addressForm,
    setAddressForm: handleAddressChange,
    addressErrors,
    paymentForm,
    setPaymentForm,
  };

  return (
    <PageShell>
      <Nav setProducts={undefined} />
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
        <SectionHeader
          eyebrow={t('checkout.secureNote')}
          title={t('checkout.title')}
          titleComponent="h1"
          subtitle={t('checkout.subtitle')}
          action={(
            <Button startIcon={<ArrowBackRoundedIcon />} variant="outlined" onClick={() => navigate('/cart')}>
              {t('checkout.backToCart')}
            </Button>
          )}
        />

        <Grid container spacing={3.5} alignItems="flex-start">
          <Grid item xs={12} md={7}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2.5, md: 4 },
                borderRadius: '8px',
                border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                background: alpha(theme.palette.background.paper, 0.78),
                backdropFilter: 'blur(18px)',
              }}
            >
              <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 4 }}>
                {stepKeys.map((key) => (
                  <Step key={key}>
                    <StepLabel>{t(`checkout.${key}`)}</StepLabel>
                  </Step>
                ))}
              </Stepper>

              {checkoutItems.length === 0 ? (
                <EmptyState
                  title={t('checkout.empty')}
                  subtitle={t('cart.empty')}
                  actionLabel={undefined}
                  onAction={undefined}
                  action={<Button variant="contained" onClick={() => navigate('/')}>{t('checkout.backToShop')}</Button>}
                  icon={undefined}
                />
              ) : (
                <>
                  {checkoutError ? <Alert severity="error" sx={{ mb: 2.5 }}>{checkoutError}</Alert> : null}
                  {checkoutBlockedItems.length > 0 ? (
                    <Alert severity="warning" sx={{ mb: 2.5 }}>
                      {t(
                        'checkout.wechat.onboardingBlocked',
                        'One or more selected items cannot be checked out until the merchant completes WeChat Pay onboarding.'
                      )}
                    </Alert>
                  ) : null}
                  <Box sx={{ mb: 3.5 }}>
                    {getStepContent(activeStep, stepProps)}
                  </Box>
                  <Stack
                    direction={{ xs: 'column-reverse', sm: 'row' }}
                    justifyContent={activeStep === 0 ? 'flex-end' : 'space-between'}
                    spacing={1.5}
                  >
                    {activeStep > 0 ? (
                      <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={handleBack}>
                        {t('checkout.previous')}
                      </Button>
                    ) : null}
                    <Button
                      variant="contained"
                      endIcon={<ArrowForwardRoundedIcon />}
                      onClick={handleNext}
                      disabled={placingOrder || checkoutItems.length === 0 || checkoutBlockedItems.length > 0}
                    >
                      {activeStep === stepKeys.length - 1
                        ? (placingOrder ? t('checkout.wechat.creating') : t('checkout.wechat.startPayment'))
                        : t('checkout.next')}
                    </Button>
                  </Stack>
                </>
              )}
            </Paper>
          </Grid>

          <Grid item xs={12} md={5}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: '8px',
                border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
                background: `linear-gradient(160deg, ${alpha(theme.palette.primary.dark, 0.96)}, ${alpha(theme.palette.primary.main, 0.88)})`,
                color: 'primary.contrastText',
                position: { md: 'sticky' },
                top: { md: 104 },
                boxShadow: `0 28px 56px ${alpha(theme.palette.primary.dark, 0.22)}`,
              }}
            >
              <Stack direction="row" spacing={1.4} alignItems="center" sx={{ mb: 2.5 }}>
                <Avatar sx={{ bgcolor: alpha(theme.palette.common.white, 0.14), color: 'inherit' }}>
                  <ReceiptLongRoundedIcon />
                </Avatar>
                <Box>
                  <Typography variant="overline" sx={{ opacity: 0.74, letterSpacing: '0.16em' }}>
                    Online Stone
                  </Typography>
                  <Typography variant="h5" sx={{ color: 'inherit' }}>
                    {t('checkout.orderSummary')}
                  </Typography>
                </Box>
              </Stack>

              <Stack spacing={1.4} sx={{ maxHeight: 320, overflow: 'auto', pr: 0.5 }}>
                {checkoutItems.map((item) => (
                  <Stack key={item.cartItemId} direction="row" spacing={1.4} alignItems="center">
                    <Avatar
                      variant="rounded"
                      src={item.imageUrl}
                      sx={{ width: 54, height: 54, borderRadius: '8px', bgcolor: alpha(theme.palette.common.white, 0.12) }}
                    >
                      <Inventory2RoundedIcon />
                    </Avatar>
                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                      <Typography noWrap fontWeight={800}>{item.name}</Typography>
                      <Typography variant="caption" sx={{ opacity: 0.72 }}>
                        {'\u00d7'} {item.quantity}
                      </Typography>
                    </Box>
                    <Typography fontWeight={900} noWrap sx={{ flex: '0 0 auto' }}>
                      {formatCurrency(Number(item.price || 0) * Number(item.quantity || 0), i18n.language)}
                    </Typography>
                  </Stack>
                ))}
              </Stack>

              <Divider sx={{ my: 2.5, borderColor: alpha(theme.palette.common.white, 0.18) }} />
              <SummaryRow label={t('checkout.selectedProducts')} value={checkoutItems.length} />
              <SummaryRow label={t('checkout.secureNote')} value={<LockRoundedIcon fontSize="small" />} />
              <Typography sx={{ opacity: 0.72, mt: 2 }}>{t('order.order details.total')}</Typography>
              <Typography variant="h3" sx={{ color: 'inherit' }}>{formattedTotal}</Typography>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </PageShell>
  );
}

const SummaryRow = ({ label, value }: SummaryRowProps) => (
  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.1, gap: 2, minWidth: 0 }}>
    <Typography sx={{ opacity: 0.74 }}>{label}</Typography>
    <Typography fontWeight={900} noWrap>{value}</Typography>
  </Stack>
);
