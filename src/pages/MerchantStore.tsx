import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Grid,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalPhoneRoundedIcon from '@mui/icons-material/LocalPhoneRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Footer from '../components/Footer';
import Nav from './Nav';
import EmptyState from '../components/ui/EmptyState';
import PageShell from '../components/ui/PageShell';
import ProductTile from '../components/ui/ProductTile';
import { fetchMerchant } from '../api/merchants';
import { fetchProducts } from '../api/products';
import type { Merchant, ProductView } from '../api/catalog';

interface StoreMetricProps {
  icon: ReactNode;
  label: ReactNode;
  value: ReactNode;
}

interface StoreStats {
  products: number;
  stock: number;
  sales: number;
}

interface ApiError {
  response?: {
    data?: {
      message?: string;
    } | string;
  };
}

const isApproved = (value: unknown) => String(value || '').toLowerCase() === 'approved';

const getErrorMessage = (error: unknown, fallback: string) => {
  const data = (error as ApiError).response?.data;
  if (typeof data === 'string') return data;
  return data?.message || fallback;
};

const MerchantStore = () => {
  const { merchantId } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const { t } = useTranslation();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [products, setProducts] = useState<ProductView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!merchantId) {
      setMerchant(null);
      setProducts([]);
      setLoading(false);
      setError(t('merchant.loadFailed', 'Merchant store could not be loaded.'));
      return;
    }

    let active = true;
    setLoading(true);
    setError('');

    const loadStore = async () => {
      try {
        const merchantItem = await fetchMerchant(merchantId);
        if (!active) return;

        if (!isApproved(merchantItem.shopStatus)) {
          setMerchant(null);
          setProducts([]);
          setError(t('merchant.notAvailable', 'This merchant store is not available yet.'));
          return;
        }

        const productItems = await fetchProducts({ merchantId, status: 'Approved' });
        if (!active) return;
        setMerchant(merchantItem);
        setProducts(productItems || []);
      } catch (fetchError) {
        console.error(fetchError);
        if (active) setError(getErrorMessage(fetchError, t('merchant.loadFailed', 'Merchant store could not be loaded.')));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadStore();
    return () => {
      active = false;
    };
  }, [merchantId, t]);

  const stats = useMemo<StoreStats>(() => ({
    products: products.length,
    stock: products.reduce((sum, product) => sum + Number(product.stock || 0), 0),
    sales: products.reduce((sum, product) => sum + Number(product.sales || 0), 0),
  }), [products]);

  return (
    <PageShell>
      <Nav setProducts={undefined} />
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
        <Button startIcon={<ArrowBackRoundedIcon />} onClick={() => navigate(-1)} variant="text" sx={{ mb: 3 }}>
          {t('product.backToStore', 'Back to store')}
        </Button>

        {error && <Alert severity="warning" sx={{ mb: 3, borderRadius: '8px' }}>{error}</Alert>}

        {loading ? (
          <Stack spacing={3}>
            <Skeleton variant="rounded" height={260} sx={{ borderRadius: '8px' }} />
            <Grid container spacing={3}>
              {[1, 2, 3].map((item) => (
                <Grid item xs={12} md={4} key={item}>
                  <Skeleton variant="rounded" height={360} sx={{ borderRadius: '8px' }} />
                </Grid>
              ))}
            </Grid>
          </Stack>
        ) : merchant && (
          <>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 3, md: 5 },
                mb: 4,
                borderRadius: '8px',
                overflow: 'hidden',
                position: 'relative',
                bgcolor: alpha(theme.palette.background.paper, 0.86),
                border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
                boxShadow: '0 34px 90px rgba(33,28,23,0.12)',
              }}
            >
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ md: 'center' }}>
                <Box
                  sx={{
                    width: 96,
                    height: 96,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    color: 'primary.contrastText',
                    bgcolor: 'primary.main',
                    flex: '0 0 auto',
                  }}
                >
                  <StorefrontRoundedIcon sx={{ fontSize: 46 }} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Chip label={t('merchant.storefront', 'Merchant store')} color="primary" variant="outlined" sx={{ mb: 1.4, borderRadius: 1 }} />
                  <Typography variant="h1" sx={{ fontSize: { xs: '3rem', md: '4.6rem' }, lineHeight: 0.95, overflowWrap: 'anywhere' }}>
                    {merchant.shopName || t('merchant.unnamed', 'Unnamed shop')}
                  </Typography>
                  <Typography color="text.secondary" sx={{ mt: 2, maxWidth: 760, lineHeight: 1.8 }}>
                    {merchant.shopDescription || t('merchant.noDescription', 'This merchant has not added a store description yet.')}
                  </Typography>
                </Box>
              </Stack>

              <Grid container spacing={2} sx={{ mt: 3 }}>
                <Grid item xs={12} sm={4}>
                  <StoreMetric icon={<Inventory2OutlinedIcon />} label={t('merchant.productCount', 'Products')} value={stats.products} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <StoreMetric icon={<TrendingUpRoundedIcon />} label={t('merchant.sales', 'Total sales')} value={stats.sales} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <StoreMetric icon={<LocalPhoneRoundedIcon />} label={t('merchant.phone', 'Phone')} value={merchant.shopPhone || t('dashboard.notSet', 'Not set')} />
                </Grid>
              </Grid>
            </Paper>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ sm: 'flex-end' }} sx={{ mb: 2.5 }}>
              <Box>
                <Typography variant="overline" color="primary.main" sx={{ fontWeight: 900, letterSpacing: 0 }}>
                  {t('merchant.collectionEyebrow', 'Store collection')}
                </Typography>
                <Typography variant="h4">{t('merchant.productsTitle', 'Approved products')}</Typography>
              </Box>
              <Typography color="text.secondary">{stats.stock} {t('product.stock', 'Stock')}</Typography>
            </Stack>

            {products.length > 0 ? (
              <Grid container spacing={3}>
                {products.map((product) => (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={product.id ?? product.productId}>
                    <ProductTile product={product} />
                  </Grid>
                ))}
              </Grid>
            ) : (
              <EmptyState
                title={t('merchant.emptyTitle', 'No approved products yet')}
                subtitle={t('merchant.emptySubtitle', 'This store is approved, but its products are still being prepared.')}
                actionLabel={t('cart.goShopping', 'Go shopping')}
                onAction={() => navigate('/')}
                action={undefined}
                icon={undefined}
              />
            )}
          </>
        )}
      </Container>
      <Footer />
    </PageShell>
  );
};

const StoreMetric = ({ icon, label, value }: StoreMetricProps) => (
  <Paper elevation={0} sx={{ p: 2.4, height: '100%', borderRadius: '8px', bgcolor: 'rgba(31,72,64,0.07)' }}>
    <Stack direction="row" spacing={1.4} alignItems="center">
      <Box sx={{ color: 'primary.main', display: 'grid', placeItems: 'center' }}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h6" sx={{ overflowWrap: 'anywhere' }}>{value}</Typography>
      </Box>
    </Stack>
  </Paper>
);

export default MerchantStore;
