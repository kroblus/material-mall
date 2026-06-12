import {
  Avatar,
  Box,
  Divider,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '../../shared/lib/formatCurrency';
import type { CheckoutStepProps } from './types';

type ReviewProps = Pick<CheckoutStepProps, 'items' | 'totalAmount' | 'user' | 'shippingAddress' | 'paymentSummary'>;

interface ReviewBlockProps {
  title: string;
  primary: string;
  secondary: string;
}

export default function Review({ items, totalAmount, user, shippingAddress, paymentSummary }: ReviewProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const userName = [user?.firstName, user?.lastName].filter(Boolean).join(' ');

  return (
    <Stack spacing={2.5}>
      <Paper
        elevation={0}
        sx={{
          p: 2,
          borderRadius: '8px',
          border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
          background: alpha(theme.palette.background.default, 0.72),
        }}
      >
        <List disablePadding>
          {items.map((item) => (
            <ListItem key={item.cartItemId} disableGutters sx={{ py: 1 }}>
              <ListItemAvatar>
                <Avatar variant="rounded" src={item.imageUrl} sx={{ borderRadius: '8px' }}>
                  <Inventory2RoundedIcon />
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={<Typography fontWeight={800}>{item.name}</Typography>}
                secondary={`${'\u00d7'} ${item.quantity}`}
              />
              <Typography fontWeight={900} noWrap sx={{ flex: '0 0 auto' }}>
                {formatCurrency(Number(item.price || 0) * Number(item.quantity || 0), i18n.language)}
              </Typography>
            </ListItem>
          ))}
        </List>
        <Divider sx={{ my: 1.5 }} />
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography fontWeight={900}>{t('order.order details.total')}</Typography>
          <Typography variant="h5" color="primary.main" noWrap>
            {formatCurrency(totalAmount, i18n.language)}
          </Typography>
        </Stack>
      </Paper>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <ReviewBlock
          title={t('checkout.shipmentDetails')}
          primary={userName || user?.email || t('checkout.currentUser')}
          secondary={shippingAddress || t('checkout.noShippingAddress')}
        />
        <ReviewBlock
          title={t('checkout.paymentDetails')}
          primary={paymentSummary || t('checkout.noPaymentMethod')}
          secondary={t('checkout.wechat.reviewNote')}
        />
      </Stack>
    </Stack>
  );
}

const ReviewBlock = ({ title, primary, secondary }: ReviewBlockProps) => {
  const theme = useTheme();

  return (
    <Box
      sx={{
        flex: 1,
        p: 2,
        borderRadius: '8px',
        border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
        background: alpha(theme.palette.background.paper, 0.64),
      }}
    >
      <Typography variant="overline" color="primary.main" sx={{ letterSpacing: '0.14em', fontWeight: 900 }}>
        {title}
      </Typography>
      <Typography fontWeight={800} sx={{ mt: 0.6 }}>{primary}</Typography>
      <Typography color="text.secondary" variant="body2" sx={{ mt: 0.5, lineHeight: 1.7 }}>
        {secondary}
      </Typography>
    </Box>
  );
};
