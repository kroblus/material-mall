import React from 'react';
import {
  Box,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '../../utils/formatCurrency';
import ProductImage from '../../components/ui/ProductImage';

const CartItem = ({ item, onAdd, onRemove, onDelete }) => {
  const theme = useTheme();
  const { i18n } = useTranslation();
  const lineTotal = Number(item.price || 0) * Number(item.quantity || 0);

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.5, sm: 1.75 },
        width: '100%',
        borderRadius: '8px',
        border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
        background: alpha(theme.palette.background.paper, 0.72),
        transition: 'transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          borderColor: alpha(theme.palette.primary.main, 0.22),
          boxShadow: `0 18px 36px ${alpha(theme.palette.primary.main, 0.08)}`,
        },
      }}
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ xs: 'stretch', sm: 'center' }}>
        <Box
          sx={{
            width: { xs: '100%', sm: 104 },
            height: { xs: 150, sm: 104 },
            borderRadius: '8px',
            overflow: 'hidden',
            flexShrink: 0,
            background: `linear-gradient(145deg, ${alpha(theme.palette.secondary.main, 0.18)}, ${alpha(theme.palette.primary.main, 0.14)})`,
          }}
        >
          <ProductImage
            src={item.imageUrl}
            alt={item.name}
            label={item.name}
            category={item.category}
            sx={{ width: '100%', height: '100%' }}
            fallbackSx={{ p: 1.5 }}
          />
        </Box>

        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography variant="overline" color="text.secondary" noWrap sx={{ display: 'block', letterSpacing: '0.14em' }}>
            {item.category || 'Selected piece'}
          </Typography>
          <Typography variant="h6" sx={{ mt: 0.2, mb: 0.8 }} noWrap>
            {item.name}
          </Typography>
          <Typography color="text.secondary" variant="body2">
            {formatCurrency(item.price, i18n.language)} × {item.quantity}
          </Typography>
        </Box>

        <Stack spacing={1.5} alignItems={{ xs: 'stretch', sm: 'flex-end' }} sx={{ minWidth: { sm: 170 } }}>
          <Typography variant="h6" color="primary.main" noWrap>
            {formatCurrency(lineTotal, i18n.language)}
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center" justifyContent={{ xs: 'space-between', sm: 'flex-end' }}>
            <Paper
              elevation={0}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                borderRadius: 999,
                border: `1px solid ${alpha(theme.palette.primary.main, 0.13)}`,
                overflow: 'hidden',
                background: alpha(theme.palette.background.default, 0.72),
              }}
            >
              <IconButton size="small" onClick={() => onRemove(item)} aria-label="Decrease quantity">
                <RemoveRoundedIcon fontSize="small" />
              </IconButton>
              <Typography sx={{ minWidth: 34, textAlign: 'center', fontWeight: 800 }}>
                {item.quantity}
              </Typography>
              <IconButton size="small" onClick={() => onAdd(item)} aria-label="Increase quantity">
                <AddRoundedIcon fontSize="small" />
              </IconButton>
            </Paper>
            <IconButton
              onClick={() => onDelete(item)}
              aria-label="Remove item"
              sx={{
                border: `1px solid ${alpha(theme.palette.error.main, 0.16)}`,
                color: 'error.main',
                background: alpha(theme.palette.error.main, 0.06),
              }}
            >
              <DeleteOutlineRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Stack>
      </Stack>
    </Paper>
  );
};

export default CartItem;
