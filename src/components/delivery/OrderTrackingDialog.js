import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Stack,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { useTranslation } from 'react-i18next';
import useDeliveryTracking from '../../hooks/useDeliveryTracking';
import { formatCurrency } from '../../shared/lib/formatCurrency';
import DeliveryTrackingMap from './DeliveryTrackingMap';

const STATUS_META = {
  pending: { color: '#c47f21', bg: '#fff0cf' },
  preparing: { color: '#9c6b1d', bg: '#fff4d6' },
  readyforpickup: { color: '#1f5f8f', bg: '#dff1ff' },
  pickedup: { color: '#1f5f8f', bg: '#dff1ff' },
  intransit: { color: '#27559a', bg: '#e5eeff' },
  delivered: { color: '#27764f', bg: '#ddf5e8' },
  cancelled: { color: '#9b3a32', bg: '#ffe0dc' },
};

const normalizeStatus = (status) => String(status || 'pending').toLowerCase();
const statusLabel = (t, status) => t(`order.delivery.statuses.${normalizeStatus(status)}`);

const formatDateTime = (value, language) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(language || undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

const OrderTrackingDialog = ({ order, onClose }) => {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [selectedDeliveryId, setSelectedDeliveryId] = useState(null);
  const orderMeta = STATUS_META[normalizeStatus(order?.status)] || STATUS_META.pending;
  const selectedDelivery = order?.deliveries?.find(
    (delivery) => delivery.deliveryPackageId === selectedDeliveryId
  ) || order?.deliveries?.[0] || null;
  const {
    tracking,
    loading: trackingLoading,
    error: trackingError,
  } = useDeliveryTracking(selectedDelivery?.deliveryPackageId, {
    enabled: Boolean(order && selectedDelivery),
    interval: 8000,
  });

  useEffect(() => {
    setSelectedDeliveryId(order?.deliveries?.[0]?.deliveryPackageId || null);
  }, [order]);

  return (
    <Dialog
      open={Boolean(order)}
      onClose={onClose}
      maxWidth="lg"
      fullScreen={fullScreen}
      fullWidth
      PaperProps={{ sx: { borderRadius: fullScreen ? 0 : '8px', background: theme.palette.background.paper } }}
    >
      {order ? (
        <>
          <DialogTitle sx={{ p: { xs: 2, md: 3 } }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
              <Box>
                <Typography variant="overline" color="primary.main" sx={{ letterSpacing: '0.16em', fontWeight: 900 }}>
                  {t('order.order details.title')}
                </Typography>
                <Typography variant="h5">#{order.id}</Typography>
              </Box>
              <IconButton onClick={onClose} aria-label={t('order.delivery.closeDetails')}>
                <CloseRoundedIcon />
              </IconButton>
            </Stack>
          </DialogTitle>
          <Divider />
          <DialogContent sx={{ p: { xs: 2, md: 3 } }}>
            <Grid container spacing={2.5}>
              <Grid item xs={12} md={4}>
                <Stack spacing={2}>
                  <Box>
                    <Chip label={statusLabel(t, order.status)} sx={{ bgcolor: orderMeta.bg, color: orderMeta.color, fontWeight: 900, mb: 1.5 }} />
                    <SummaryRow label={t('order.order details.date')} value={order.purchaseDate || '-'} />
                    <SummaryRow label={t('order.product quantity')} value={order.qty} />
                    <SummaryRow label={t('order.delivery.packages', 'Packages')} value={order.deliveries?.length || 0} />
                    <SummaryRow label={t('order.order details.amount')} value={formatCurrency(order.amount, i18n.language)} />
                  </Box>
                  <Divider />
                  <Box>
                    <Typography variant="h6" sx={{ mb: 1 }}>
                      {t('order.delivery.selectPackage', 'Delivery packages')}
                    </Typography>
                    {order.deliveries?.length > 0 ? (
                      <Stack spacing={1}>
                        {order.deliveries.map((delivery) => {
                          const deliveryMeta = STATUS_META[normalizeStatus(delivery.status)] || STATUS_META.preparing;
                          const selected = delivery.deliveryPackageId === selectedDelivery?.deliveryPackageId;
                          return (
                            <Button
                              key={delivery.deliveryPackageId}
                              variant={selected ? 'contained' : 'outlined'}
                              color={selected ? 'primary' : 'inherit'}
                              onClick={() => setSelectedDeliveryId(delivery.deliveryPackageId)}
                              sx={{ justifyContent: 'space-between', gap: 1, textAlign: 'left', px: 1.5 }}
                            >
                              <span>{delivery.shopName || t('order.delivery.merchantPackage', 'Merchant package')}</span>
                              <span>{statusLabel(t, delivery.status)}</span>
                            </Button>
                          );
                        })}
                      </Stack>
                    ) : (
                      <Typography color="text.secondary">
                        {t('order.delivery.empty', 'Delivery packages will appear after checkout processing begins.')}
                      </Typography>
                    )}
                  </Box>
                  {selectedDelivery ? (
                    <>
                      <Divider />
                      <Box>
                        <Typography variant="h6" sx={{ mb: 0.7 }}>
                          {t('order.delivery.courier', 'Courier')}
                        </Typography>
                        <Typography>
                          {selectedDelivery.deliveryPersonName || t('order.delivery.waitingAssignment', 'Waiting for assignment')}
                        </Typography>
                        {selectedDelivery.deliveryPersonPhone ? (
                          <Typography color="text.secondary" variant="body2">
                            {selectedDelivery.deliveryPersonPhone}
                          </Typography>
                        ) : null}
                      </Box>
                      <Box>
                        <Typography variant="h6" sx={{ mb: 0.7 }}>
                          {t('order.order details.product')}
                        </Typography>
                        <Typography color="text.secondary" variant="body2">
                          {(selectedDelivery.items || []).map((item) => `${item.name} x ${item.qty}`).join(', ') || '-'}
                        </Typography>
                      </Box>
                    </>
                  ) : null}
                  <Divider />
                  <Box>
                    <Typography variant="overline" color="secondary.main" sx={{ letterSpacing: '0.14em', fontWeight: 900 }}>
                      {t('order.order details.address')}
                    </Typography>
                    <Typography>{order.billingAddress}</Typography>
                  </Box>
                </Stack>
              </Grid>
              <Grid item xs={12} md={8}>
                <Stack spacing={2}>
                  <Box>
                    <Typography variant="h6">
                      {t('order.delivery.liveLocation', 'Live delivery location')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t('order.delivery.liveLocationSubtitle', 'The map refreshes automatically while this window is open.')}
                    </Typography>
                  </Box>
                  {selectedDelivery ? (
                    <>
                      {trackingError ? (
                        <Typography color="error.main" variant="body2">
                          {t('order.delivery.trackingError', 'Live location could not be refreshed.')}
                        </Typography>
                      ) : null}
                      <DeliveryTrackingMap tracking={tracking} loading={trackingLoading} height={360} />
                      <Box>
                        <Typography variant="h6" sx={{ mb: 1 }}>
                          {t('order.delivery.timeline', 'Delivery timeline')}
                        </Typography>
                        <DeliveryTimeline
                          events={selectedDelivery.events}
                          formatDate={(value) => formatDateTime(value, i18n.language)}
                          t={t}
                        />
                      </Box>
                    </>
                  ) : (
                    <Typography color="text.secondary">
                      {t('order.delivery.empty', 'Delivery packages will appear after checkout processing begins.')}
                    </Typography>
                  )}
                </Stack>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2, md: 3 }, pb: { xs: 2, md: 3 } }}>
            <Button onClick={onClose} variant="contained">{t('common.close', 'Close')}</Button>
          </DialogActions>
        </>
      ) : null}
    </Dialog>
  );
};

const DeliveryTimeline = ({ events = [], formatDate, t }) => (
  <Stack spacing={1}>
    {events.map((event) => {
      const eventMeta = STATUS_META[normalizeStatus(event.status)] || STATUS_META.preparing;
      return (
        <Stack key={event.deliveryEventId} direction="row" spacing={1.2} alignItems="flex-start">
          <Box
            sx={{
              width: 10,
              height: 10,
              mt: 0.7,
              borderRadius: '50%',
              background: eventMeta.color,
              boxShadow: `0 0 0 4px ${eventMeta.bg}`,
              flex: '0 0 auto',
            }}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography fontWeight={800}>{statusLabel(t, event.status)}</Typography>
            <Typography variant="caption" color="text.secondary">
              {[formatDate(event.createdAt), event.note].filter(Boolean).join(' | ')}
            </Typography>
          </Box>
        </Stack>
      );
    })}
  </Stack>
);

const SummaryRow = ({ label, value }) => (
  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.3, gap: 2 }}>
    <Typography color="text.secondary">{label}</Typography>
    <Typography fontWeight={900} textAlign="right" noWrap>{value}</Typography>
  </Stack>
);

export default OrderTrackingDialog;
