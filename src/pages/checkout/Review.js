import React from 'react';
import PropTypes from 'prop-types';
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
import { formatCurrency } from '../../utils/formatCurrency';

export default function Review({ items, totalAmount, user, shippingAddress, paymentSummary }) {
  const theme = useTheme();
  const { i18n } = useTranslation();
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
                secondary={`× ${item.quantity}`}
              />
              <Typography fontWeight={900} noWrap sx={{ flex: '0 0 auto' }}>
                {formatCurrency(Number(item.price || 0) * Number(item.quantity || 0), i18n.language)}
              </Typography>
            </ListItem>
          ))}
        </List>
        <Divider sx={{ my: 1.5 }} />
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography fontWeight={900}>Total</Typography>
          <Typography variant="h5" color="primary.main" noWrap>
            {formatCurrency(totalAmount, i18n.language)}
          </Typography>
        </Stack>
      </Paper>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <ReviewBlock
          title="Shipment details"
          primary={userName || user?.email || 'Current user'}
          secondary={shippingAddress || 'No shipping address'}
        />
        <ReviewBlock
          title="Payment details"
          primary={paymentSummary || 'No payment method selected'}
          secondary="Payment will be attached to this order."
        />
      </Stack>
    </Stack>
  );
}

const ReviewBlock = ({ title, primary, secondary }) => {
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

Review.propTypes = {
  items: PropTypes.arrayOf(PropTypes.object).isRequired,
  totalAmount: PropTypes.number.isRequired,
  user: PropTypes.object.isRequired,
  shippingAddress: PropTypes.string.isRequired,
  paymentSummary: PropTypes.string.isRequired,
};
