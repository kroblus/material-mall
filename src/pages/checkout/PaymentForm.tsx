import type { ReactNode } from 'react';
import {
  Alert,
  Box,
  Card,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import PhoneIphoneRoundedIcon from '@mui/icons-material/PhoneIphoneRounded';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import SecurityRoundedIcon from '@mui/icons-material/SecurityRounded';
import { useTranslation } from 'react-i18next';
import type { PaymentFormValue, PaymentType } from './types';

interface PaymentFormProps {
  value: PaymentFormValue;
  onChange: (nextValue: PaymentFormValue) => void;
}

interface WechatPaymentOptionProps {
  active: boolean;
  value: PaymentType;
  icon: ReactNode;
  title: string;
  subtitle: string;
}

export default function PaymentForm({ value, onChange }: PaymentFormProps) {
  const { t } = useTranslation();

  return (
    <Stack spacing={3}>
      <Alert severity="info" icon={<SecurityRoundedIcon />} sx={{ borderRadius: '8px' }}>
        {t('checkout.wechat.reservationNote')}
      </Alert>
      <FormControl component="fieldset" fullWidth>
        <FormLabel component="legend" sx={{ mb: 1.5, fontWeight: 900 }}>
          {t('checkout.wechat.chooseChannel')}
        </FormLabel>
        <RadioGroup
          aria-label={t('checkout.wechat.chooseChannel')}
          name="paymentType"
          value={value.paymentType}
          onChange={(event) => onChange({ ...value, paymentType: event.target.value as PaymentType })}
          sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1.5 }}
        >
          <WechatPaymentOption
            active={value.paymentType === 'wechatNative'}
            value="wechatNative"
            icon={<QrCode2RoundedIcon color="primary" />}
            title={t('checkout.wechat.nativeTitle')}
            subtitle={t('checkout.wechat.nativeSubtitle')}
          />
          <WechatPaymentOption
            active={value.paymentType === 'wechatH5'}
            value="wechatH5"
            icon={<PhoneIphoneRoundedIcon color="primary" />}
            title={t('checkout.wechat.h5Title')}
            subtitle={t('checkout.wechat.h5Subtitle')}
          />
        </RadioGroup>
      </FormControl>
    </Stack>
  );
}

const WechatPaymentOption = ({ active, value, icon, title, subtitle }: WechatPaymentOptionProps) => (
  <Card
    elevation={0}
    sx={(theme) => ({
      borderRadius: '8px',
      border: '1px solid',
      borderColor: active ? 'primary.main' : 'divider',
      background: active ? alpha(theme.palette.primary.main, 0.08) : 'background.paper',
    })}
  >
    <FormControlLabel
      value={value}
      control={<Radio />}
      label={(
        <Stack direction="row" spacing={1.4} alignItems="center" sx={{ py: 1.3, pr: 1.5 }}>
          {icon}
          <Box>
            <Typography fontWeight={900}>{title}</Typography>
            <Typography variant="body2" color="text.secondary">{subtitle}</Typography>
          </Box>
        </Stack>
      )}
      sx={{ m: 0, width: '100%', alignItems: 'center' }}
    />
  </Card>
);
