import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import {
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
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import { useTranslation } from 'react-i18next';
import { fetchCart } from '../../api/cart';
import { checkoutCart } from '../../api/orders';
import { clearCartState, setCartItems } from '../../redux/reducers/cartSlice';
import EmptyState from '../../components/ui/EmptyState';
import PageShell from '../../components/ui/PageShell';
import SectionHeader from '../../components/ui/SectionHeader';
import Nav from '../Nav';
import AddressForm from './AddressForm';
import PaymentForm from './PaymentForm';
import Review from './Review';
import { formatCurrency } from '../../utils/formatCurrency';

const stepKeys = ['shippingAddress', 'paymentDetails', 'reviewOrder'];
const EMPTY_CART_ITEMS = [];
const EMPTY_SELECTED_IDS = [];

const getStepContent = (step, props) => {
  switch (step) {
    case 0:
      return <AddressForm value={props.addressForm} onChange={props.setAddressForm} errors={props.addressErrors} />;
    case 1:
      return <PaymentForm value={props.paymentForm} onChange={props.setPaymentForm} errors={props.paymentErrors} />;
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
  const { user } = useSelector((state) => state.user);
  const rawCartItems = useSelector((state) => state.cart.items);
  const cartItems = rawCartItems || EMPTY_CART_ITEMS;
  const selectedCartItemIds = location.state?.cartItemIds || EMPTY_SELECTED_IDS;
  const [activeStep, setActiveStep] = useState(0);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [addressErrors, setAddressErrors] = useState({});
  const [paymentErrors, setPaymentErrors] = useState({});
  const [addressForm, setAddressForm] = useState({
    firstName: '',
    lastName: '',
    address1: '',
    address2: '',
    city: '',
    state: '',
    zip: '',
    country: '',
    saveAddress: true,
  });
  const [paymentForm, setPaymentForm] = useState({
    paymentType: 'creditCard',
    cardNumber: '',
    cvv: '',
    cardName: '',
    expirationDate: '',
    rememberCard: false,
  });

  useEffect(() => {
    if (!user?.userId) {
      navigate('/login');
      return;
    }
    fetchCart(user.userId)
      .then((cart) => dispatch(setCartItems(cart.items || [])))
      .catch(console.error);
  }, [dispatch, navigate, user?.userId]);

  useEffect(() => {
    setAddressForm((current) => ({
      ...current,
      firstName: current.firstName || user?.firstName || '',
      lastName: current.lastName || user?.lastName || '',
      address1: current.address1 || user?.address || '',
    }));
  }, [user?.firstName, user?.lastName, user?.address]);

  const checkoutItems = useMemo(() => {
    if (selectedCartItemIds.length === 0) return cartItems;
    const selectedIds = new Set(selectedCartItemIds);
    return cartItems.filter((item) => selectedIds.has(item.cartItemId));
  }, [cartItems, selectedCartItemIds]);

  const totalAmount = checkoutItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
    0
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
  const paymentSummary = paymentForm.paymentType === 'creditCard'
    ? `Card ending ${paymentForm.cardNumber.replace(/\D/g, '').slice(-4) || '----'}`
    : 'Bank transfer';

  const handleAddressChange = (nextValue) => {
    setAddressForm(nextValue);
    if (Object.keys(addressErrors).length > 0) setAddressErrors({});
  };

  const handlePaymentChange = (nextValue) => {
    setPaymentForm(nextValue);
    if (Object.keys(paymentErrors).length > 0) setPaymentErrors({});
  };

  const validateAddress = () => {
    const requiredFields = ['firstName', 'lastName', 'address1', 'city', 'state', 'zip', 'country'];
    const nextErrors = requiredFields.reduce((errors, field) => {
      if (!String(addressForm[field] || '').trim()) {
        errors[field] = t('checkout.validation.required', 'This field is required.');
      }
      return errors;
    }, {});
    setAddressErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validatePayment = () => {
    if (paymentForm.paymentType !== 'creditCard') {
      setPaymentErrors({});
      return true;
    }

    const digits = paymentForm.cardNumber.replace(/\D/g, '');
    const cvvDigits = paymentForm.cvv.replace(/\D/g, '');
    const [month] = paymentForm.expirationDate.split('/');
    const monthNumber = Number(month);
    const nextErrors = {};

    if (digits.length !== 16) nextErrors.cardNumber = t('checkout.validation.cardNumber', 'Enter a 16 digit card number.');
    if (cvvDigits.length !== 3) nextErrors.cvv = t('checkout.validation.cvv', 'Enter a 3 digit CVV.');
    if (!paymentForm.cardName.trim()) nextErrors.cardName = t('checkout.validation.required', 'This field is required.');
    if (!/^\d{2}\/\d{2}$/.test(paymentForm.expirationDate) || monthNumber < 1 || monthNumber > 12) {
      nextErrors.expirationDate = t('checkout.validation.expirationDate', 'Use MM/YY format.');
    }

    setPaymentErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = async () => {
    if (activeStep === 0 && !validateAddress()) return;
    if (activeStep === 1 && !validatePayment()) return;

    if (activeStep !== stepKeys.length - 1) {
      setActiveStep((step) => step + 1);
      return;
    }
    if (!user?.userId || checkoutItems.length === 0) return;

    setPlacingOrder(true);
    try {
      const order = await checkoutCart(user.userId, {
        cartItemIds: checkoutItems.map((item) => item.cartItemId),
        shippingAddress,
        paymentMethod: paymentForm.paymentType,
        paymentSummary,
        saveAddress: addressForm.saveAddress,
      });
      setCreatedOrder(order);
      dispatch(clearCartState());
      setActiveStep((step) => step + 1);
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleBack = () => setActiveStep((step) => Math.max(0, step - 1));

  const stepProps = {
    items: checkoutItems,
    totalAmount,
    user,
    shippingAddress,
    paymentSummary,
    addressForm,
    setAddressForm: handleAddressChange,
    addressErrors,
    paymentForm,
    setPaymentForm: handlePaymentChange,
    paymentErrors,
  };

  return (
    <PageShell>
      <Nav />
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
        <SectionHeader
          eyebrow={t('checkout.secureNote', 'Secure checkout')}
          title={t('checkout.title', 'Checkout')}
          titleComponent="h1"
          subtitle={t('checkout.subtitle', 'A calmer path from cart to order.')}
          action={(
            <Button startIcon={<ArrowBackRoundedIcon />} variant="outlined" onClick={() => navigate('/cart')}>
              {t('checkout.backToCart', 'Back to cart')}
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
              <Stepper activeStep={Math.min(activeStep, stepKeys.length - 1)} alternativeLabel sx={{ mb: 4 }}>
                {stepKeys.map((key) => (
                  <Step key={key}>
                    <StepLabel>{t(`checkout.${key}`)}</StepLabel>
                  </Step>
                ))}
              </Stepper>

              {activeStep === stepKeys.length ? (
                <Stack spacing={2.2} alignItems="flex-start" sx={{ py: 3 }}>
                  <Avatar
                    sx={{
                      width: 72,
                      height: 72,
                      bgcolor: alpha(theme.palette.primary.main, 0.12),
                      color: 'primary.main',
                    }}
                  >
                    <CheckCircleRoundedIcon fontSize="large" />
                  </Avatar>
                  <Typography variant="h3">{t('checkout.successTitle', 'Thank you for your order.')}</Typography>
                  <Typography color="text.secondary" sx={{ maxWidth: 620, lineHeight: 1.8 }}>
                    {t('checkout.successSubtitle', {
                      id: createdOrder?.id || '—',
                      defaultValue: 'Your order #{{id}} is created and waiting for processing.',
                    })}
                  </Typography>
                  <Button variant="contained" onClick={() => navigate('/order', { state: { createdOrder } })}>
                    {t('checkout.goToOrders', 'Go to my orders')}
                  </Button>
                </Stack>
              ) : checkoutItems.length === 0 ? (
                <EmptyState
                  title={t('checkout.empty', 'No products selected for checkout.')}
                  subtitle={t('cart.empty')}
                  action={<Button variant="contained" onClick={() => navigate('/')}>{t('checkout.backToShop', 'Back to shop')}</Button>}
                />
              ) : (
                <>
                  <Box sx={{ mb: 3.5 }}>
                    {getStepContent(activeStep, stepProps)}
                  </Box>
                  <Stack
                    direction={{ xs: 'column-reverse', sm: 'row' }}
                    justifyContent={activeStep === 0 ? 'flex-end' : 'space-between'}
                    spacing={1.5}
                  >
                    {activeStep > 0 && (
                      <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={handleBack}>
                        {t('checkout.previous', 'Previous')}
                      </Button>
                    )}
                    <Button
                      variant="contained"
                      endIcon={<ArrowForwardRoundedIcon />}
                      onClick={handleNext}
                      disabled={placingOrder || checkoutItems.length === 0}
                    >
                      {activeStep === stepKeys.length - 1
                        ? (placingOrder ? t('checkout.placingOrder', 'Placing order...') : t('checkout.placeOrder', 'Place order'))
                        : t('checkout.next', 'Next')}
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
                    {t('checkout.orderSummary', 'Order summary')}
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
                        × {item.quantity}
                      </Typography>
                    </Box>
                    <Typography fontWeight={900} noWrap sx={{ flex: '0 0 auto' }}>
                      {formatCurrency(Number(item.price || 0) * Number(item.quantity || 0), i18n.language)}
                    </Typography>
                  </Stack>
                ))}
              </Stack>

              <Divider sx={{ my: 2.5, borderColor: alpha(theme.palette.common.white, 0.18) }} />
              <SummaryRow label={t('checkout.selectedProducts', 'Selected products')} value={checkoutItems.length} />
              <SummaryRow label={t('checkout.secureNote', 'Secure checkout')} value={<LockRoundedIcon fontSize="small" />} />
              <Typography sx={{ opacity: 0.72, mt: 2 }}>{t('order.order details.total', 'Total')}</Typography>
              <Typography variant="h3" sx={{ color: 'inherit' }}>{formattedTotal}</Typography>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </PageShell>
  );
}

const SummaryRow = ({ label, value }) => (
  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.1, gap: 2, minWidth: 0 }}>
    <Typography sx={{ opacity: 0.74 }}>{label}</Typography>
    <Typography fontWeight={900} noWrap>{value}</Typography>
  </Stack>
);
