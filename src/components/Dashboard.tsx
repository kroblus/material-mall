import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Grid,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import ShoppingCartRoundedIcon from '@mui/icons-material/ShoppingCartRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Footer from './Footer';
import EmptyState from './ui/EmptyState';
import PageShell from './ui/PageShell';
import SectionHeader from './ui/SectionHeader';
import Nav from '../pages/Nav';
import { fetchCart } from '../api/cart';
import { fetchOrdersByUser } from '../api/orders';
import { clearHistory, fetchFavorites, fetchHistory, removeFavorite, removeHistory } from '../api/userActivity';
import type { ApiId, CartItemView, OrderView } from '../api/commerce';
import type { ProductView } from '../api/catalog';
import type { UserSession } from '../api/session';
import { getApiErrorMessage } from '../api/errors';
import { setCartItems } from '../redux/reducers/cartSlice';
import { formatCurrency } from '../shared/lib/formatCurrency';
import ProductImage from './ui/ProductImage';

interface DashboardRootState {
  cart: {
    items?: CartItemView[];
  };
  user: UserSession;
}

interface DashboardOrder {
  id?: number;
  date?: string;
  amount: number;
  status: string;
  qty: number;
}

interface SummaryLineProps {
  label: ReactNode;
  value: ReactNode;
}

interface MetricCardProps {
  icon: ReactNode;
  label: ReactNode;
  value: ReactNode;
  actionLabel: ReactNode;
  onAction: () => void;
}

interface ProductActivityPanelProps {
  id: string;
  icon: ReactNode;
  title: ReactNode;
  subtitle: ReactNode;
  products: ProductView[];
  loading: boolean;
  emptyTitle: ReactNode;
  emptySubtitle: ReactNode;
  actionLabel: string;
  onProductClick: (productId: ApiId) => void;
  onRemove: (productId: ApiId) => void | Promise<void>;
  extraAction?: ReactNode;
}

const EMPTY_CART_ITEMS: CartItemView[] = [];

const productKey = (product: ProductView) => String(product.id ?? product.productId ?? product.name ?? 'product');

const productId = (product: ProductView): ApiId | undefined => product.id ?? product.productId;

const normalizeOrder = (order: OrderView): DashboardOrder => ({
  id: order.id ?? order.orderId,
  date: order.orderDate ?? order.purchaseDate,
  amount: Number(order.totalAmount ?? order.amount ?? 0),
  status: order.status ?? order.orderStatus ?? 'Pending',
  qty: (order.items || []).reduce((sum, item) => sum + Number(item.quantity ?? item.qty ?? 0), 0),
});

const Dashboard = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { t, i18n } = useTranslation();
  const { user } = useSelector((state: DashboardRootState) => state.user);
  const cartItems = useSelector((state: DashboardRootState) => state.cart.items || EMPTY_CART_ITEMS);
  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  const [favorites, setFavorites] = useState<ProductView[]>([]);
  const [history, setHistory] = useState<ProductView[]>([]);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const [activityError, setActivityError] = useState('');

  useEffect(() => {
    if (!user?.userId) {
      navigate('/login');
      return;
    }

    setLoading(true);
    setDashboardError('');
    Promise.all([
      fetchCart(user.userId).then((cart) => {
        dispatch(setCartItems(cart.items || []));
        return cart.items || [];
      }),
      fetchOrdersByUser(user.userId).then((items) => items || []),
      fetchFavorites(user.userId).then((items) => items || []),
      fetchHistory(user.userId).then((items) => items || []),
    ])
      .then(([, orderItems, favoriteItems, historyItems]) => {
        setOrders(orderItems.map(normalizeOrder));
        setFavorites(favoriteItems);
        setHistory(historyItems);
      })
      .catch((error) => {
        console.error(error);
        setDashboardError(getApiErrorMessage(error, t('dashboard.loadError', 'Dashboard data could not be loaded.')));
      })
      .finally(() => setLoading(false));
  }, [dispatch, navigate, t, user?.userId]);

  const totals = useMemo(() => {
    const cartQuantity = cartItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const cartTotal = cartItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0);
    const orderTotal = orders.reduce((sum, order) => sum + Number(order.amount || 0), 0);

    return {
      cartQuantity,
      cartTotal,
      orderCount: orders.length,
      orderTotal,
      favoriteCount: favorites.length,
      historyCount: history.length,
      lastOrder: [...orders].sort((a, b) => (
        new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
      ))[0],
    };
  }, [cartItems, favorites.length, history.length, orders]);

  const handleRemoveFavorite = async (nextProductId: ApiId) => {
    if (!user?.userId) return;
    setActivityError('');
    try {
      await removeFavorite(user.userId, nextProductId);
      setFavorites((items) => items.filter((item) => String(productId(item)) !== String(nextProductId)));
    } catch (error) {
      setActivityError(getApiErrorMessage(error, t('dashboard.removeFavoriteFailed', 'Favorite could not be removed.')));
    }
  };

  const handleRemoveHistory = async (nextProductId: ApiId) => {
    if (!user?.userId) return;
    setActivityError('');
    try {
      await removeHistory(user.userId, nextProductId);
      setHistory((items) => items.filter((item) => String(productId(item)) !== String(nextProductId)));
    } catch (error) {
      setActivityError(getApiErrorMessage(error, t('dashboard.removeHistoryFailed', 'History item could not be removed.')));
    }
  };

  const handleClearHistory = async () => {
    if (!user?.userId) return;
    setActivityError('');
    try {
      await clearHistory(user.userId);
      setHistory([]);
    } catch (error) {
      setActivityError(getApiErrorMessage(error, t('dashboard.clearHistoryFailed', 'Browsing history could not be cleared.')));
    }
  };

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || t('dashboard.customer', 'Customer');

  return (
    <PageShell>
      <Nav setProducts={undefined} />
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
        <SectionHeader
          eyebrow={t('dashboard.eyebrow', 'Account')}
          title={t('dashboard.title', 'My account')}
          titleComponent="h1"
          subtitle={t('dashboard.subtitle', 'Track your cart, orders, and profile from one place.')}
          action={(
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2}>
              <Button variant="outlined" onClick={() => navigate('/userProfile')}>
                {t('dashboard.editProfile', 'Edit profile')}
              </Button>
              <Button variant="contained" endIcon={<ArrowForwardRoundedIcon />} onClick={() => navigate('/')}>
                {t('cart.goShopping', 'Go shopping')}
              </Button>
            </Stack>
          )}
        />

        {dashboardError ? <Alert severity="warning" sx={{ mb: 3, borderRadius: '8px' }}>{dashboardError}</Alert> : null}
        {activityError ? <Alert severity="error" sx={{ mb: 3, borderRadius: '8px' }}>{activityError}</Alert> : null}

        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                height: '100%',
                borderRadius: '8px',
                border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
                background: alpha(theme.palette.background.paper, 0.78),
              }}
            >
              <Stack spacing={2.2}>
                <Box
                  sx={{
                    width: 70,
                    height: 70,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    color: 'primary.contrastText',
                    bgcolor: 'primary.main',
                  }}
                >
                  <PersonRoundedIcon fontSize="large" />
                </Box>
                <Box>
                  <Typography variant="h4">{displayName}</Typography>
                  <Typography color="text.secondary" sx={{ mt: 0.8, lineHeight: 1.7 }}>
                    {user?.email || t('dashboard.noEmail', 'No email on file')}
                  </Typography>
                </Box>
                <Divider />
                <SummaryLine label={t('profile.phone', 'Phone')} value={user?.phoneNumber || t('dashboard.notSet', 'Not set')} />
                <SummaryLine label={t('profile.address', 'Address')} value={user?.address || t('dashboard.notSet', 'Not set')} />
              </Stack>
            </Paper>
          </Grid>

          <Grid item xs={12} md={8}>
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={4}>
                <MetricCard
                  icon={<ShoppingCartRoundedIcon />}
                  label={t('dashboard.cartItems', 'Cart items')}
                  value={loading ? <Skeleton width={84} /> : totals.cartQuantity}
                  actionLabel={t('cart.title', 'Cart')}
                  onAction={() => navigate('/cart')}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <MetricCard
                  icon={<ReceiptLongRoundedIcon />}
                  label={t('dashboard.orders', 'Orders')}
                  value={loading ? <Skeleton width={84} /> : totals.orderCount}
                  actionLabel={t('order.title', 'Orders')}
                  onAction={() => navigate('/order')}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <MetricCard
                  icon={<StorefrontRoundedIcon />}
                  label={t('dashboard.cartValue', 'Cart value')}
                  value={loading ? <Skeleton width={112} /> : formatCurrency(totals.cartTotal, i18n.language)}
                  actionLabel={t('checkout.title', 'Checkout')}
                  onAction={() => navigate('/checkout')}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <MetricCard
                  icon={<FavoriteRoundedIcon />}
                  label={t('dashboard.favorites', 'Favorites')}
                  value={loading ? <Skeleton width={84} /> : totals.favoriteCount}
                  actionLabel={t('dashboard.viewFavorites', 'View favorites')}
                  onAction={() => document.getElementById('dashboard-favorites')?.scrollIntoView({ behavior: 'smooth' })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <MetricCard
                  icon={<HistoryRoundedIcon />}
                  label={t('dashboard.history', 'Browsing history')}
                  value={loading ? <Skeleton width={84} /> : totals.historyCount}
                  actionLabel={t('dashboard.viewHistory', 'View history')}
                  onAction={() => document.getElementById('dashboard-history')?.scrollIntoView({ behavior: 'smooth' })}
                />
              </Grid>

              <Grid item xs={12}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 3,
                    borderRadius: '8px',
                    border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
                    background: alpha(theme.palette.background.paper, 0.78),
                  }}
                >
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" sx={{ mb: 2.5 }}>
                    <Box>
                      <Typography variant="h5">{t('dashboard.recentOrders', 'Recent orders')}</Typography>
                      <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                        {t('dashboard.recentOrdersSubtitle', 'A quick read on your latest purchase activity.')}
                      </Typography>
                    </Box>
                    <Button variant="outlined" onClick={() => navigate('/order')}>
                      {t('dashboard.viewAllOrders', 'View all orders')}
                    </Button>
                  </Stack>

                  {loading ? (
                    <Stack spacing={1.2}>
                      <Skeleton variant="rounded" height={76} />
                      <Skeleton variant="rounded" height={76} />
                    </Stack>
                  ) : orders.length > 0 ? (
                    <Stack spacing={1.2}>
                      {orders.slice(0, 3).map((order) => (
                        <Stack
                          key={order.id ?? `${order.date ?? 'order'}-${order.amount}`}
                          direction={{ xs: 'column', sm: 'row' }}
                          spacing={1.5}
                          justifyContent="space-between"
                          sx={{
                            p: 1.5,
                            borderRadius: '8px',
                            border: `1px solid ${alpha(theme.palette.primary.main, 0.10)}`,
                          }}
                        >
                          <Stack direction="row" spacing={1.2} alignItems="center">
                            <LocalShippingRoundedIcon color="primary" />
                            <Box>
                              <Typography fontWeight={900}>
                                {t('order.order', 'Order')} #{order.id}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {order.date || t('dashboard.noDate', 'Date unavailable')} - {order.qty} {t('order.order details.product quantity', 'items')}
                              </Typography>
                            </Box>
                          </Stack>
                          <Stack direction="row" spacing={1.2} alignItems="center">
                            <Chip size="small" label={order.status} />
                            <Typography fontWeight={900}>{formatCurrency(order.amount, i18n.language)}</Typography>
                          </Stack>
                        </Stack>
                      ))}
                    </Stack>
                  ) : (
                    <EmptyState
                      title={t('order.emptyTitle', 'No orders yet')}
                      subtitle={t('dashboard.noOrdersHint', 'When you finish checkout, your order timeline will appear here.')}
                      actionLabel={t('cart.goShopping', 'Go shopping')}
                      onAction={() => navigate('/')}
                      action={undefined}
                      icon={undefined}
                    />
                  )}
                </Paper>
              </Grid>

              <Grid item xs={12}>
                <ProductActivityPanel
                  id="dashboard-favorites"
                  icon={<FavoriteRoundedIcon />}
                  title={t('dashboard.favoriteProducts', 'Favorite products')}
                  subtitle={t('dashboard.favoriteSubtitle', 'Products saved for a closer look.')}
                  products={favorites}
                  loading={loading}
                  emptyTitle={t('dashboard.noFavorites', 'No favorites yet')}
                  emptySubtitle={t('dashboard.noFavoritesHint', 'Save a product from its detail page and it will appear here.')}
                  actionLabel={t('dashboard.removeFavorite', 'Remove favorite')}
                  onProductClick={(nextProductId: ApiId) => navigate(`/product/${nextProductId}`)}
                  onRemove={handleRemoveFavorite}
                  extraAction={undefined}
                />
              </Grid>

              <Grid item xs={12}>
                <ProductActivityPanel
                  id="dashboard-history"
                  icon={<HistoryRoundedIcon />}
                  title={t('dashboard.historyProducts', 'Browsing history')}
                  subtitle={t('dashboard.historySubtitle', 'Your latest product views, newest first.')}
                  products={history}
                  loading={loading}
                  emptyTitle={t('dashboard.noHistory', 'No browsing history yet')}
                  emptySubtitle={t('dashboard.noHistoryHint', 'Open a product detail page and it will be saved here.')}
                  actionLabel={t('dashboard.removeHistory', 'Remove from history')}
                  onProductClick={(nextProductId: ApiId) => navigate(`/product/${nextProductId}`)}
                  onRemove={handleRemoveHistory}
                  extraAction={history.length > 0 ? (
                    <Button size="small" variant="outlined" onClick={handleClearHistory}>
                      {t('dashboard.clearHistory', 'Clear history')}
                    </Button>
                  ) : undefined}
                />
              </Grid>

              <Grid item xs={12}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 3,
                    borderRadius: '8px',
                    border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
                    background: `linear-gradient(150deg, ${alpha(theme.palette.primary.main, 0.96)}, ${alpha(theme.palette.primary.dark, 0.94)})`,
                    color: 'primary.contrastText',
                  }}
                >
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }} justifyContent="space-between">
                    <Box>
                      <Typography variant="overline" sx={{ opacity: 0.75, letterSpacing: 0 }}>
                        {t('dashboard.nextStep', 'Next step')}
                      </Typography>
                      <Typography variant="h5" sx={{ color: 'inherit', mt: 0.4 }}>
                        {totals.cartQuantity > 0
                          ? t('dashboard.checkoutReady', 'Your cart is ready for checkout.')
                          : t('dashboard.browsePrompt', 'Find something useful for your next order.')}
                      </Typography>
                    </Box>
                    <Button
                      variant="contained"
                      onClick={() => navigate(totals.cartQuantity > 0 ? '/cart' : '/')}
                      endIcon={<ArrowForwardRoundedIcon />}
                      sx={{
                        color: 'primary.dark',
                        bgcolor: 'background.paper',
                        '&:hover': { bgcolor: alpha(theme.palette.background.paper, 0.88) },
                      }}
                    >
                      {totals.cartQuantity > 0 ? t('cart.title', 'Open cart') : t('home.title', 'Mall')}
                    </Button>
                  </Stack>
                </Paper>
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </Container>
      <Footer />
    </PageShell>
  );
};

const SummaryLine = ({ label, value }: SummaryLineProps) => (
  <Stack spacing={0.4}>
    <Typography variant="overline" color="primary.main" sx={{ letterSpacing: 0, fontWeight: 900 }}>
      {label}
    </Typography>
    <Typography color="text.secondary" sx={{ lineHeight: 1.55 }}>
      {value}
    </Typography>
  </Stack>
);

const MetricCard = ({ icon, label, value, actionLabel, onAction }: MetricCardProps) => {
  const theme = useTheme();

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        height: '100%',
        borderRadius: '8px',
        border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
        background: alpha(theme.palette.background.paper, 0.78),
      }}
    >
      <Stack spacing={1.5}>
        <Stack direction="row" spacing={1} alignItems="center" color="primary.main">
          {icon}
          <Typography color="text.secondary">{label}</Typography>
        </Stack>
        <Typography variant="h4">{value}</Typography>
        <Button size="small" variant="text" endIcon={<ArrowForwardRoundedIcon />} onClick={onAction} sx={{ alignSelf: 'flex-start', px: 0 }}>
          {actionLabel}
        </Button>
      </Stack>
    </Paper>
  );
};

const ProductActivityPanel = ({
  id,
  icon,
  title,
  subtitle,
  products,
  loading,
  emptyTitle,
  emptySubtitle,
  actionLabel,
  onProductClick,
  onRemove,
  extraAction,
}: ProductActivityPanelProps) => {
  const theme = useTheme();

  return (
    <Paper
      id={id}
      elevation={0}
      sx={{
        p: 3,
        borderRadius: '8px',
        border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
        background: alpha(theme.palette.background.paper, 0.78),
      }}
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" sx={{ mb: 2.5 }}>
        <Stack direction="row" spacing={1.2} alignItems="center">
          <Box sx={{ color: 'primary.main', display: 'grid', placeItems: 'center' }}>{icon}</Box>
          <Box>
            <Typography variant="h5">{title}</Typography>
            <Typography color="text.secondary" sx={{ mt: 0.4 }}>{subtitle}</Typography>
          </Box>
        </Stack>
        {extraAction}
      </Stack>

      {loading ? (
        <Stack spacing={1.2}>
          <Skeleton variant="rounded" height={84} />
          <Skeleton variant="rounded" height={84} />
        </Stack>
      ) : products.length > 0 ? (
        <Grid container spacing={1.5}>
          {products.slice(0, 6).map((product) => {
            const nextProductId = productId(product);
            const productName = product.name || product.productName || '';

            return (
            <Grid item xs={12} sm={6} key={productKey(product)}>
              <Paper
                elevation={0}
                sx={{
                  p: 1.2,
                  borderRadius: '8px',
                  border: `1px solid ${alpha(theme.palette.primary.main, 0.10)}`,
                }}
              >
                <Stack direction="row" spacing={1.4} alignItems="center">
                  <Box sx={{ width: 72, height: 72, borderRadius: '8px', overflow: 'hidden', flex: '0 0 auto' }}>
                    <ProductImage
                      src={product.imageUrl}
                      alt={productName}
                      label={productName}
                      category={product.category}
                      sx={{ width: '100%', height: '100%' }}
                    />
                  </Box>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Button
                      variant="text"
                      onClick={() => {
                        if (nextProductId !== undefined) onProductClick(nextProductId);
                      }}
                      disabled={nextProductId === undefined}
                      sx={{ p: 0, minHeight: 0, justifyContent: 'flex-start', textAlign: 'left' }}
                    >
                      <Typography fontWeight={900} noWrap>{productName}</Typography>
                    </Button>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {product.category || product.shopName || ''}
                    </Typography>
                  </Box>
                  <Tooltip title={actionLabel}>
                    <span>
                    <IconButton
                      aria-label={actionLabel}
                      disabled={nextProductId === undefined}
                      onClick={() => {
                        if (nextProductId !== undefined) onRemove(nextProductId);
                      }}
                    >
                      <DeleteOutlineRoundedIcon />
                    </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              </Paper>
            </Grid>
            );
          })}
        </Grid>
      ) : (
        <EmptyState
          title={emptyTitle}
          subtitle={emptySubtitle}
          actionLabel={undefined}
          onAction={undefined}
          action={undefined}
          icon={undefined}
        />
      )}
    </Paper>
  );
};

export default Dashboard;
