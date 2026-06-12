import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import {
  Avatar,
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { fetchOrdersByUser } from '../api/orders';
import type { ApiId, DeliveryPackage, DeliveryStatus, OrderStatus, OrderView } from '../api/commerce';
import type { UserSession } from '../api/session';
import { getApiErrorMessage } from '../api/errors';
import EmptyState from '../components/ui/EmptyState';
import Footer from '../components/Footer';
import PageShell from '../components/ui/PageShell';
import SectionHeader from '../components/ui/SectionHeader';
import Nav from './Nav';
import { formatCurrency } from '../shared/lib/formatCurrency';
import OrderTrackingDialog from '../components/delivery/OrderTrackingDialog';

interface StatusVisual {
  color: string;
  bg: string;
}

const statusMeta: Record<string, StatusVisual> = {
  pending: { color: '#c47f21', bg: '#fff0cf' },
  processing: { color: '#1f5f8f', bg: '#dff1ff' },
  shipped: { color: '#1f5f8f', bg: '#dff1ff' },
  preparing: { color: '#9c6b1d', bg: '#fff4d6' },
  readyforpickup: { color: '#1f5f8f', bg: '#dff1ff' },
  pickedup: { color: '#1f5f8f', bg: '#dff1ff' },
  intransit: { color: '#27559a', bg: '#e5eeff' },
  delivered: { color: '#27764f', bg: '#ddf5e8' },
  cancelled: { color: '#9b3a32', bg: '#ffe0dc' },
};

interface DisplayOrderItem {
  orderDetailId?: number;
  name?: string;
  price: number;
  qty: number;
  image?: string;
  merchantId?: number;
  shopName?: string;
  fulfillmentStatus?: OrderStatus;
}

interface DisplayDelivery extends Omit<DeliveryPackage, 'items'> {
  items: DisplayOrderItem[];
}

export interface DisplayOrder {
  id: ApiId;
  qty: number;
  purchaseDate?: string;
  billingAddress: string;
  amount: number;
  status?: OrderStatus;
  items: DisplayOrderItem[];
  deliveries: DisplayDelivery[];
}

interface OrderRootState {
  user: UserSession;
}

interface OrderLocationState {
  createdOrder?: OrderView;
}

interface OrderCardProps {
  order: DisplayOrder;
  onOpen: () => void;
}

interface MetaProps {
  icon: ReactElement;
  text: ReactNode;
}

interface SummaryRowProps {
  label: string;
  value: ReactNode;
}

const normalizeStatus = (status: unknown) => String(status || 'pending').toLowerCase();

const normalizeOrderForDisplay = (order: Partial<OrderView> = {}): DisplayOrder | null => {
  const id = order.id ?? order.orderId;
  if (id === undefined) return null;

  const items = (order.items || []).map((item): DisplayOrderItem => ({
    orderDetailId: item.orderDetailId,
    name: item.name,
    price: Number(item.price || 0),
    qty: Number(item.quantity ?? item.qty ?? 0),
    image: item.imageUrl ?? item.image,
    merchantId: item.merchantId,
    shopName: item.shopName,
    fulfillmentStatus: item.fulfillmentStatus,
  }));

  return {
    id,
    qty: items.reduce((sum, item) => sum + item.qty, 0),
    purchaseDate: order.orderDate ?? order.purchaseDate,
    billingAddress: order.billingAddress || order.shippingAddress || '-',
    amount: Number(order.totalAmount ?? order.amount ?? 0),
    status: order.status ?? order.orderStatus,
    items,
    deliveries: (order.deliveries || []).map((delivery): DisplayDelivery => ({
      ...delivery,
      status: delivery.status as DeliveryStatus,
      items: (delivery.items || []).map((item): DisplayOrderItem => ({
        orderDetailId: item.orderDetailId,
        name: item.name,
        price: Number(item.price || 0),
        qty: Number(item.quantity ?? item.qty ?? 0),
        image: item.imageUrl ?? item.image,
        merchantId: item.merchantId,
        shopName: item.shopName,
        fulfillmentStatus: item.fulfillmentStatus,
      })),
      events: delivery.events || [],
    })),
  };
};

const mergeOrderViews = (orders: DisplayOrder[] = []) => {
  const byId = new Map<string, DisplayOrder>();
  orders.forEach((order) => {
    const existing = byId.get(String(order.id));
    byId.set(String(order.id), existing ? {
      ...existing,
      ...order,
      items: order.items.length ? order.items : existing.items,
      deliveries: order.deliveries.length ? order.deliveries : existing.deliveries,
    } : order);
  });
  return Array.from(byId.values());
};

const Order = () => {
  const { user } = useSelector((state: OrderRootState) => state.user);
  const [orders, setOrders] = useState<DisplayOrder[]>([]);
  const [orderError, setOrderError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<DisplayOrder | null>(null);
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const loadOrders = useCallback(() => {
    if (!user?.userId) {
      navigate('/login');
      return;
    }

    const immediateOrder = normalizeOrderForDisplay(
      (location.state as OrderLocationState | null)?.createdOrder,
    );
    if (immediateOrder?.id) {
      setOrders([immediateOrder]);
    }

    setOrderError('');
    fetchOrdersByUser(user.userId)
      .then((items) => {
        const fetchedOrders = (items || []).map(normalizeOrderForDisplay).filter(Boolean) as DisplayOrder[];
        setOrders(mergeOrderViews(immediateOrder ? [immediateOrder, ...fetchedOrders] : fetchedOrders));
      })
      .catch((error) => {
        setOrders(immediateOrder ? [immediateOrder] : []);
        setOrderError(getApiErrorMessage(
          error,
          t('order.loadError', 'Orders could not be loaded. Please check the API service.'),
        ));
      });
  }, [location.state, navigate, t, user?.userId]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const totals = useMemo(() => ({
    count: orders.length,
    items: orders.reduce((sum, order) => sum + order.qty, 0),
    amount: orders.reduce((sum, order) => sum + order.amount, 0),
  }), [orders]);

  return (
    <PageShell>
      <Nav setProducts={undefined} />
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
        <SectionHeader
          eyebrow={t('order.eyebrow')}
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
            {orderError ? (
              <Alert
                severity="warning"
                sx={{ mb: 3, borderRadius: '8px' }}
                action={<Button color="inherit" size="small" onClick={loadOrders}>{t('common.retry', 'Retry')}</Button>}
              >
                {orderError}
              </Alert>
            ) : null}

            {orders.length === 0 && !orderError ? (
              <EmptyState
                title={t('order.emptyTitle', 'No orders yet')}
                subtitle={t('order.emptySubtitle', 'Your completed purchases will appear here.')}
                actionLabel={undefined}
                onAction={undefined}
                action={<Button variant="contained" onClick={() => navigate('/')}>{t('cart.goShopping')}</Button>}
                icon={undefined}
              />
            ) : (
              <Stack spacing={2.2}>
                {orders.map((order) => (
                  <OrderCard key={String(order.id)} order={order} onOpen={() => setSelectedOrder(order)} />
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
                {t('order.accountLedger')}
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

      <OrderTrackingDialog order={selectedOrder} onClose={() => setSelectedOrder(null)} />
      <Footer />
    </PageShell>
  );
};

const OrderCard = ({ order, onOpen }: OrderCardProps) => {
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
              label={t(`order.delivery.statuses.${normalizeStatus(order.status)}`)}
              sx={{ bgcolor: meta.bg, color: meta.color, fontWeight: 900 }}
            />
          </Stack>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 0.6, md: 2.2 }} color="text.secondary">
            <Meta icon={<ScheduleRoundedIcon />} text={order.purchaseDate || '-'} />
            <Meta icon={<LocationOnRoundedIcon />} text={order.billingAddress || '-'} />
            <Meta icon={<Inventory2RoundedIcon />} text={`${order.qty} ${t('order.product quantity', 'items')}`} />
            <Meta icon={<LocalShippingRoundedIcon />} text={`${order.deliveries?.length || 0} ${t('order.delivery.packages', 'packages')}`} />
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

const Meta = ({ icon, text }: MetaProps) => (
  <Stack direction="row" spacing={0.7} alignItems="center" sx={{ minWidth: 0 }}>
    {icon}
    <Typography variant="body2" noWrap>{text}</Typography>
  </Stack>
);

const SummaryRow = ({ label, value }: SummaryRowProps) => (
  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.3, gap: 2 }}>
    <Typography color="text.secondary">{label}</Typography>
    <Typography fontWeight={900} textAlign="right" noWrap>{value}</Typography>
  </Stack>
);

export default Order;
