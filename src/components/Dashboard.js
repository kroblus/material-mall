import React, { useEffect, useMemo, useState } from 'react';
import {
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
import { setCartItems } from '../redux/reducers/cartSlice';
import { formatCurrency } from '../utils/formatCurrency';
import ProductImage from './ui/ProductImage';

const normalizeOrder = (order = {}) => ({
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
  const { user } = useSelector((state) => state.user);
  const cartItems = useSelector((state) => state.cart.items || []);
  const [orders, setOrders] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.userId) {
      navigate('/login');
      return;
    }

    setLoading(true);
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
      })
      .finally(() => setLoading(false));
  }, [dispatch, navigate, user?.userId]);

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
      lastOrder: [...orders].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))[0],
    };
  }, [cartItems, favorites.length, history.length, orders]);

  const handleRemoveFavorite = async (productId) => {
    await removeFavorite(user.userId, productId);
    setFavorites((items) => items.filter((item) => String(item.id) !== String(productId)));
  };

  const handleRemoveHistory = async (productId) => {
    await removeHistory(user.userId, productId);
    setHistory((items) => items.filter((item) => String(item.id) !== String(productId)));
  };

  const handleClearHistory = async () => {
    await clearHistory(user.userId);
    setHistory([]);
  };

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || t('dashboard.customer', 'Customer');

  return (
    <PageShell>
      <Nav />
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
                          key={order.id}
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
                                {order.date || t('dashboard.noDate', 'Date unavailable')} · {order.qty} {t('order.order details.product quantity', 'items')}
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
                  onProductClick={(productId) => navigate(`/product/${productId}`)}
                  onRemove={handleRemoveFavorite}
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
                  onProductClick={(productId) => navigate(`/product/${productId}`)}
                  onRemove={handleRemoveHistory}
                  extraAction={history.length > 0 ? (
                    <Button size="small" variant="outlined" onClick={handleClearHistory}>
                      {t('dashboard.clearHistory', 'Clear history')}
                    </Button>
                  ) : null}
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

const SummaryLine = ({ label, value }) => (
  <Stack spacing={0.4}>
    <Typography variant="overline" color="primary.main" sx={{ letterSpacing: 0, fontWeight: 900 }}>
      {label}
    </Typography>
    <Typography color="text.secondary" sx={{ lineHeight: 1.55 }}>
      {value}
    </Typography>
  </Stack>
);

const MetricCard = ({ icon, label, value, actionLabel, onAction }) => {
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
}) => {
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
          {products.slice(0, 6).map((product) => (
            <Grid item xs={12} sm={6} key={product.id}>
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
                      alt={product.name}
                      label={product.name}
                      category={product.category}
                      sx={{ width: '100%', height: '100%' }}
                    />
                  </Box>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Button
                      variant="text"
                      onClick={() => onProductClick(product.id)}
                      sx={{ p: 0, minHeight: 0, justifyContent: 'flex-start', textAlign: 'left' }}
                    >
                      <Typography fontWeight={900} noWrap>{product.name}</Typography>
                    </Button>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {product.category || product.shopName || ''}
                    </Typography>
                  </Box>
                  <Tooltip title={actionLabel}>
                    <IconButton aria-label={actionLabel} onClick={() => onRemove(product.id)}>
                      <DeleteOutlineRoundedIcon />
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Paper>
            </Grid>
          ))}
        </Grid>
      ) : (
        <EmptyState
          title={emptyTitle}
          subtitle={emptySubtitle}
        />
      )}
    </Paper>
  );
};

export default Dashboard;
