import React, { useEffect, useMemo, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { fetchOrdersByUser } from '../api/orders';
import EmptyState from '../components/ui/EmptyState';
import Footer from '../components/Footer';
import PageShell from '../components/ui/PageShell';
import SectionHeader from '../components/ui/SectionHeader';
import Nav from './Nav';
import { formatCurrency } from '../utils/formatCurrency';

const statusMeta = {
  pending: { color: '#c47f21', bg: '#fff0cf', label: 'Pending' },
  processing: { color: '#1f5f8f', bg: '#dff1ff', label: 'Processing' },
  shipped: { color: '#1f5f8f', bg: '#dff1ff', label: 'Shipped' },
  delivered: { color: '#27764f', bg: '#ddf5e8', label: 'Delivered' },
  cancelled: { color: '#9b3a32', bg: '#ffe0dc', label: 'Cancelled' },
};

const normalizeStatus = (status) => String(status || 'pending').toLowerCase();

const normalizeOrderView = (order = {}) => ({
  id: order.id ?? order.orderId,
  qty: (order.items || []).reduce((sum, item) => sum + Number(item.quantity ?? item.qty ?? 0), 0),
  purchaseDate: order.orderDate ?? order.purchaseDate,
  billingAddress: order.billingAddress || order.shippingAddress || '—',
  amount: Number(order.totalAmount ?? order.amount ?? 0),
  status: order.status ?? order.orderStatus,
  items: (order.items || []).map((item) => ({
    name: item.name,
    price: Number(item.price || 0),
    qty: Number(item.quantity ?? item.qty ?? 0),
    image: item.imageUrl ?? item.image,
  })),
});

const mergeOrderViews = (orders = []) => {
  const byId = new Map();
  orders.filter((order) => order?.id).forEach((order) => {
    const existing = byId.get(String(order.id));
    byId.set(String(order.id), existing ? {
      ...existing,
      ...order,
      items: order.items?.length ? order.items : existing.items,
    } : order);
  });
  return Array.from(byId.values());
};

const Order = () => {
  const { user } = useSelector((state) => state.user);
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!user?.userId) {
      navigate('/login');
      return;
    }

    const immediateOrder = location.state?.createdOrder
      ? normalizeOrderView(location.state.createdOrder)
      : null;
    if (immediateOrder?.id) {
      setOrders([immediateOrder]);
    }

    fetchOrdersByUser(user.userId)
      .then((items) => {
        const fetchedOrders = (items || []).map(normalizeOrderView);
        setOrders(mergeOrderViews(immediateOrder ? [immediateOrder, ...fetchedOrders] : fetchedOrders));
      })
      .catch(console.error);
  }, [location.state, navigate, user?.userId]);

  const totals = useMemo(() => ({
    count: orders.length,
    items: orders.reduce((sum, order) => sum + order.qty, 0),
    amount: orders.reduce((sum, order) => sum + order.amount, 0),
  }), [orders]);

  return (
    <PageShell>
      <Nav />
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
        <SectionHeader
          eyebrow="Orders"
          title={t('order.title')}
          titleComponent="h1"
          subtitle={t('order.emptySubtitle', 'Your completed purchases will appear here.')}
          action={(
            <Button variant="outlined" onClick={() => navigate('/')}>
              {t('product.backToStore')}
            </Button>
          )}
        />

        <Grid container spacing={3.5} alignItems="flex-start">
          <Grid item xs={12} md={8}>
            {orders.length === 0 ? (
              <EmptyState
                title={t('order.emptyTitle', 'No orders yet')}
                subtitle={t('order.emptySubtitle', 'Your completed purchases will appear here.')}
                action={<Button variant="contained" onClick={() => navigate('/')}>{t('cart.goShopping')}</Button>}
              />
            ) : (
              <Stack spacing={2.2}>
                {orders.map((order) => (
                  <OrderCard key={order.id} order={order} onOpen={() => setSelectedOrder(order)} />
                ))}
              </Stack>
            )}
          </Grid>

          <Grid item xs={12} md={4}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: '8px',
                border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
                background: alpha(theme.palette.background.paper, 0.78),
                backdropFilter: 'blur(18px)',
                position: { md: 'sticky' },
                top: { md: 104 },
              }}
            >
              <Typography variant="overline" color="primary.main" sx={{ letterSpacing: '0.16em', fontWeight: 900 }}>
                Account ledger
              </Typography>
              <Typography variant="h4" noWrap sx={{ mt: 0.5, mb: 2.5 }}>
                {formatCurrency(totals.amount, i18n.language)}
              </Typography>
              <SummaryRow label={t('order.order', 'Orders')} value={totals.count} />
              <SummaryRow label={t('order.product quantity', 'Quantity')} value={totals.items} />
              <Divider sx={{ my: 2.5 }} />
              <Stack direction="row" spacing={1.2} alignItems="center" color="text.secondary">
                <LocalShippingRoundedIcon fontSize="small" />
                <Typography variant="body2">
                  {t('checkout.shippingNote', 'Address and payment stay attached to this order only.')}
                </Typography>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Container>

      <OrderDetailDialog order={selectedOrder} onClose={() => setSelectedOrder(null)} />
      <Footer />
    </PageShell>
  );
};

const OrderCard = ({ order, onOpen }) => {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const meta = statusMeta[normalizeStatus(order.status)] || statusMeta.pending;

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, md: 2.5 },
        borderRadius: '8px',
        border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
        background: alpha(theme.palette.background.paper, 0.76),
        backdropFilter: 'blur(16px)',
        transition: 'transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease',
        '&:hover': {
          transform: 'translateY(-3px)',
          borderColor: alpha(theme.palette.primary.main, 0.22),
          boxShadow: `0 24px 52px ${alpha(theme.palette.primary.dark, 0.11)}`,
        },
      }}
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.2} alignItems={{ xs: 'stretch', sm: 'center' }}>
        <Avatar
          sx={{
            width: 64,
            height: 64,
            bgcolor: alpha(theme.palette.primary.main, 0.12),
            color: 'primary.main',
          }}
        >
          <ReceiptLongRoundedIcon />
        </Avatar>

        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Stack direction="row" spacing={1} flexWrap="wrap" alignItems="center" sx={{ mb: 0.8 }}>
            <Typography variant="h6">
              {t('order.order')} #{order.id}
            </Typography>
            <Chip
              size="small"
              label={meta.label}
              sx={{ bgcolor: meta.bg, color: meta.color, fontWeight: 900 }}
            />
          </Stack>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 0.6, md: 2.2 }} color="text.secondary">
            <Meta icon={<ScheduleRoundedIcon />} text={order.purchaseDate || '—'} />
            <Meta icon={<LocationOnRoundedIcon />} text={order.billingAddress || '—'} />
            <Meta icon={<Inventory2RoundedIcon />} text={`${order.qty} ${t('order.product quantity', 'items')}`} />
          </Stack>
        </Box>

        <Stack spacing={1.2} alignItems={{ xs: 'stretch', sm: 'flex-end' }} sx={{ minWidth: 150 }}>
          <Typography variant="h5" color="primary.main" noWrap>
            {formatCurrency(order.amount, i18n.language)}
          </Typography>
          <Button variant="outlined" onClick={onOpen}>
            {t('order.order details.open')}
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
};

const OrderDetailDialog = ({ order, onClose }) => {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const meta = statusMeta[normalizeStatus(order?.status)] || statusMeta.pending;

  return (
    <Dialog
      open={Boolean(order)}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '8px',
          background: theme.palette.background.paper,
        },
      }}
    >
      {order && (
        <>
          <DialogTitle sx={{ p: 3 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
              <Box>
                <Typography variant="overline" color="primary.main" sx={{ letterSpacing: '0.16em', fontWeight: 900 }}>
                  {t('order.order details.title')}
                </Typography>
                <Typography variant="h5">#{order.id}</Typography>
              </Box>
              <IconButton onClick={onClose} aria-label="Close order details">
                <CloseRoundedIcon />
              </IconButton>
            </Stack>
          </DialogTitle>
          <Divider />
          <DialogContent sx={{ p: 3 }}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={4}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: '8px',
                    background: alpha(theme.palette.primary.main, 0.07),
                    border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                  }}
                >
                  <Chip label={meta.label} sx={{ bgcolor: meta.bg, color: meta.color, fontWeight: 900, mb: 2 }} />
                  <SummaryRow label={t('order.order details.date')} value={order.purchaseDate || '—'} />
                  <SummaryRow label={t('order.product quantity')} value={order.qty} />
                  <SummaryRow label={t('order.order details.amount')} value={formatCurrency(order.amount, i18n.language)} />
                </Paper>
              </Grid>
              <Grid item xs={12} md={8}>
                <Typography variant="h6" sx={{ mb: 1.5 }}>
                  {t('order.order details.product')}
                </Typography>
                <Stack spacing={1.2}>
                  {order.items.map((item, index) => (
                    <Stack
                      key={`${item.name}-${index}`}
                      direction="row"
                      spacing={1.5}
                      alignItems="center"
                      sx={{
                        p: 1.4,
                        borderRadius: '8px',
                        border: `1px solid ${alpha(theme.palette.primary.main, 0.09)}`,
                      }}
                    >
                      <Avatar src={item.image} variant="rounded" sx={{ width: 58, height: 58, borderRadius: '8px' }}>
                        <Inventory2RoundedIcon />
                      </Avatar>
                      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Typography fontWeight={900} noWrap>{item.name}</Typography>
                        <Typography variant="caption" color="text.secondary">× {item.qty}</Typography>
                      </Box>
                      <Typography fontWeight={900} noWrap sx={{ flex: '0 0 auto' }}>
                        {formatCurrency(item.price * item.qty, i18n.language)}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Grid>
              <Grid item xs={12}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: '8px',
                    background: alpha(theme.palette.secondary.main, 0.08),
                    border: `1px solid ${alpha(theme.palette.secondary.main, 0.16)}`,
                  }}
                >
                  <Typography variant="overline" color="secondary.main" sx={{ letterSpacing: '0.14em', fontWeight: 900 }}>
                    {t('order.order details.address')}
                  </Typography>
                  <Typography>{order.billingAddress}</Typography>
                </Paper>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 3 }}>
            <Button onClick={onClose} variant="contained">
              {t('common.close', 'Close')}
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
};

const Meta = ({ icon, text }) => (
  <Stack direction="row" spacing={0.7} alignItems="center" sx={{ minWidth: 0 }}>
    {React.cloneElement(icon, { fontSize: 'small' })}
    <Typography variant="body2" noWrap>{text}</Typography>
  </Stack>
);

const SummaryRow = ({ label, value }) => (
  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.3, gap: 2 }}>
    <Typography color="text.secondary">{label}</Typography>
    <Typography fontWeight={900} textAlign="right" noWrap>{value}</Typography>
  </Stack>
);

export default Order;
