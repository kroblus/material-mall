import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  Container,
  Divider,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import DeleteSweepRoundedIcon from '@mui/icons-material/DeleteSweepRounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import ShoppingBagRoundedIcon from '@mui/icons-material/ShoppingBagRounded';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CartItem from './CartItem';
import EmptyState from '../../components/ui/EmptyState';
import PageShell from '../../components/ui/PageShell';
import SectionHeader from '../../components/ui/SectionHeader';
import Nav from '../Nav';
import { setCartItems } from '../../redux/reducers/cartSlice';
import { fetchCart, removeCartItem, updateCartItem } from '../../api/cart';
import { formatCurrency } from '../../utils/formatCurrency';

const EMPTY_CART_ITEMS = [];

const Cart = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const rawCartItems = useSelector((state) => state.cart.items);
  const cartItems = rawCartItems || EMPTY_CART_ITEMS;
  const { user } = useSelector((state) => state.user);
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (!user?.userId) return;
    fetchCart(user.userId)
      .then((cart) => dispatch(setCartItems(cart.items || [])))
      .catch(console.error);
  }, [dispatch, user?.userId]);

  useEffect(() => {
    setSelectedItems((current) => {
      const liveIds = new Set(cartItems.map((item) => item.cartItemId));
      return new Set([...current].filter((itemId) => liveIds.has(itemId)));
    });
  }, [cartItems]);

  const selectedCartItems = useMemo(
    () => cartItems.filter((item) => selectedItems.has(item.cartItemId)),
    [cartItems, selectedItems]
  );

  const totalAmount = selectedCartItems.reduce(
    (acc, item) => acc + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );

  const totalItems = cartItems.reduce((acc, item) => acc + Number(item.quantity || 0), 0);
  const allSelected = cartItems.length > 0 && selectedItems.size === cartItems.length;

  const refreshCart = async () => {
    const cart = await fetchCart(user.userId);
    dispatch(setCartItems(cart.items || []));
  };

  const handleAdd = async (item) => {
    if (!user?.userId) return navigate('/login');
    setIsUpdating(true);
    try {
      const cart = await updateCartItem(user.userId, item.cartItemId, Number(item.quantity || 0) + 1);
      dispatch(setCartItems(cart.items || []));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRemove = async (item) => {
    if (!user?.userId) return navigate('/login');
    setIsUpdating(true);
    try {
      const nextQuantity = Number(item.quantity || 0) - 1;
      const cart = nextQuantity > 0
        ? await updateCartItem(user.userId, item.cartItemId, nextQuantity)
        : await removeCartItem(user.userId, item.cartItemId);
      dispatch(setCartItems(cart.items || []));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async (item) => {
    if (!user?.userId) return navigate('/login');
    setIsUpdating(true);
    try {
      const cart = await removeCartItem(user.userId, item.cartItemId);
      dispatch(setCartItems(cart.items || []));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSelectItem = (itemId) => {
    setSelectedItems((current) => {
      const next = new Set(current);
      next.has(itemId) ? next.delete(itemId) : next.add(itemId);
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedItems(allSelected ? new Set() : new Set(cartItems.map((item) => item.cartItemId)));
  };

  const handleClearSelected = async () => {
    if (!user?.userId || selectedCartItems.length === 0) return;
    setIsUpdating(true);
    try {
      await Promise.all(selectedCartItems.map((item) => removeCartItem(user.userId, item.cartItemId)));
      await refreshCart();
      setSelectedItems(new Set());
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <PageShell>
      <Nav />
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
        <SectionHeader
          eyebrow="Cart"
          title={t('cart.title')}
          titleComponent="h1"
          subtitle={t('checkout.subtitle', 'A calmer path from cart to order.')}
          action={(
            <Button startIcon={<ArrowBackRoundedIcon />} onClick={() => navigate('/')} variant="outlined">
              {t('product.backToStore')}
            </Button>
          )}
        />

        <Grid container spacing={3.5} alignItems="flex-start">
          <Grid item xs={12} md={8}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2, md: 3 },
                borderRadius: '8px',
                border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                background: alpha(theme.palette.background.paper, 0.74),
                backdropFilter: 'blur(18px)',
              }}
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                alignItems={{ xs: 'stretch', sm: 'center' }}
                justifyContent="space-between"
                sx={{ mb: 2.5 }}
              >
                <Stack direction="row" spacing={1.2} alignItems="center">
                  <Checkbox checked={allSelected} onChange={handleSelectAll} disabled={cartItems.length === 0} />
                  <Box>
                    <Typography fontWeight={800}>{t('cart.selectAll')}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {totalItems} {t('home.productsCount', 'products')}
                    </Typography>
                  </Box>
                </Stack>
                <Stack direction="row" spacing={1} flexWrap="wrap">
                  <Chip
                    icon={<ShoppingBagRoundedIcon />}
                    label={`${selectedItems.size} ${t('cart.selectedItems', 'Selected items')}`}
                    color="primary"
                    variant="outlined"
                  />
                  {selectedItems.size > 0 && (
                    <Button
                      startIcon={<DeleteSweepRoundedIcon />}
                      onClick={handleClearSelected}
                      color="error"
                      variant="outlined"
                      disabled={isUpdating}
                    >
                      {t('cart.removeSelected')}
                    </Button>
                  )}
                </Stack>
              </Stack>

              {cartItems.length > 0 ? (
                <Stack spacing={1.7}>
                  {cartItems.map((item) => (
                    <Stack key={item.cartItemId} direction="row" spacing={1.2} alignItems="center">
                      <Checkbox
                        checked={selectedItems.has(item.cartItemId)}
                        onChange={() => handleSelectItem(item.cartItemId)}
                      />
                      <CartItem item={item} onAdd={handleAdd} onRemove={handleRemove} onDelete={handleDelete} />
                    </Stack>
                  ))}
                </Stack>
              ) : (
                <EmptyState
                  title={t('cart.empty')}
                  subtitle={t('home.heroSubtitle')}
                  action={(
                    <Button variant="contained" onClick={() => navigate('/')}>
                      {t('cart.goShopping')}
                    </Button>
                  )}
                />
              )}
            </Paper>
          </Grid>

          <Grid item xs={12} md={4}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: '8px',
                border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
                background: `linear-gradient(155deg, ${alpha(theme.palette.primary.dark, 0.96)}, ${alpha(theme.palette.primary.main, 0.9)})`,
                color: 'primary.contrastText',
                position: { md: 'sticky' },
                top: { md: 104 },
                boxShadow: `0 28px 56px ${alpha(theme.palette.primary.dark, 0.22)}`,
              }}
            >
              <Typography variant="overline" sx={{ opacity: 0.74, letterSpacing: '0.18em' }}>
                Online Stone
              </Typography>
              <Typography variant="h4" sx={{ mt: 0.5, mb: 3, color: 'inherit' }}>
                {t('cart.summary')}
              </Typography>

              <SummaryRow label={t('cart.selectedItems')} value={selectedItems.size} />
              <SummaryRow label={t('cart.totalItems')} value={totalItems} />
              <SummaryRow label={t('checkout.secureNote', 'Secure checkout')} value={<LockRoundedIcon fontSize="small" />} />
              <Divider sx={{ my: 2.5, borderColor: alpha(theme.palette.common.white, 0.18) }} />
              <Typography sx={{ opacity: 0.76 }}>{t('order.order details.total', 'Total')}</Typography>
              <Typography variant="h3" sx={{ color: 'inherit', mb: 2.5 }}>
                {formatCurrency(totalAmount, i18n.language)}
              </Typography>
              <Button
                variant="contained"
                fullWidth
                disabled={selectedItems.size === 0 || isUpdating}
                onClick={() => navigate('/checkout', { state: { cartItemIds: [...selectedItems] } })}
                sx={{
                  py: 1.45,
                  color: 'primary.dark',
                  bgcolor: 'background.paper',
                  '&:hover': { bgcolor: alpha(theme.palette.background.paper, 0.88) },
                }}
              >
                {t('cart.buy')}
              </Button>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2.5, opacity: 0.78 }}>
                <LocalShippingRoundedIcon fontSize="small" />
                <Typography variant="body2">{t('checkout.shippingNote', 'Address and payment stay attached to this order only.')}</Typography>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </PageShell>
  );
};

const SummaryRow = ({ label, value }) => (
  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.4, gap: 2, minWidth: 0 }}>
    <Typography sx={{ opacity: 0.74 }}>{label}</Typography>
    <Typography fontWeight={900} noWrap>{value}</Typography>
  </Stack>
);

export default Cart;
