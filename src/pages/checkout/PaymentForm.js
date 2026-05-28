import * as React from 'react';
import PropTypes from 'prop-types';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/system';

import AccountBalanceRoundedIcon from '@mui/icons-material/AccountBalanceRounded';
import CreditCardRoundedIcon from '@mui/icons-material/CreditCardRounded';
import SimCardRoundedIcon from '@mui/icons-material/SimCardRounded';
import WarningRoundedIcon from '@mui/icons-material/WarningRounded';
import { alpha, useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';

const FormGrid = styled('div')(() => ({
    display: 'flex',
    flexDirection: 'column',
}));

export default function PaymentForm({ value, onChange, errors = {} }) {
    const theme = useTheme();
    const { t } = useTranslation();
    const cardDigits = value.cardNumber || '0000 0000 0000 0000';
    const cardName = value.cardName || 'Card holder';
    const expirationDate = value.expirationDate || 'MM/YY';
    const updateField = (field) => (event) => {
        onChange({ ...value, [field]: event.target.value });
    };

    const updatePaymentType = (paymentType) => {
        onChange({ ...value, paymentType });
    };

    const handleCardNumberChange = (event) => {
        const digits = event.target.value.replace(/\D/g, '').slice(0, 16);
        onChange({ ...value, cardNumber: digits.replace(/(\d{4})(?=\d)/g, '$1 ') });
    };

    const handleCvvChange = (event) => {
        onChange({ ...value, cvv: event.target.value.replace(/\D/g, '').slice(0, 3) });
    };

    const handleExpirationDateChange = (event) => {
        const digits = event.target.value.replace(/\D/g, '').slice(0, 4);
        onChange({ ...value, expirationDate: digits.replace(/(\d{2})(?=\d{2})/, '$1/') });
    };

    return (
        <Stack spacing={3} useFlexGap>
            <FormControl component="fieldset" fullWidth>
                <RadioGroup
                    aria-label="Payment options"
                    name="paymentType"
                    value={value.paymentType}
                    onChange={(event) => updatePaymentType(event.target.value)}
                    sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5 }}
                >
                    <PaymentOption
                        active={value.paymentType === 'creditCard'}
                        icon={<CreditCardRoundedIcon color="primary" fontSize="small" />}
                        title={t('checkout.card', 'Card')}
                        subtitle={t('checkout.cardSubtitle', 'Fast card payment')}
                        onClick={() => updatePaymentType('creditCard')}
                    />
                    <PaymentOption
                        active={value.paymentType === 'bankTransfer'}
                        icon={<AccountBalanceRoundedIcon color="primary" fontSize="small" />}
                        title={t('checkout.bankAccount', 'Bank account')}
                        subtitle={t('checkout.bankSubtitle', 'Manual transfer')}
                        onClick={() => updatePaymentType('bankTransfer')}
                    />
                </RadioGroup>
            </FormControl>

            {value.paymentType === 'creditCard' && (
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', lg: '0.95fr 1.05fr' },
                        gap: 2,
                        alignItems: 'stretch',
                    }}
                >
                    <Box
                        sx={{
                            p: 2.5,
                            minHeight: 226,
                            borderRadius: '8px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            color: 'primary.contrastText',
                            background: `linear-gradient(145deg, ${theme.palette.primary.dark}, ${theme.palette.primary.main})`,
                            border: `1px solid ${alpha(theme.palette.common.white, 0.18)}`,
                            boxShadow: `0 22px 42px ${alpha(theme.palette.primary.dark, 0.18)}`,
                        }}
                    >
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                            <Typography variant="overline" sx={{ opacity: 0.72, letterSpacing: '0.16em' }}>
                                {t('checkout.creditCard', 'Credit card')}
                            </Typography>
                            <CreditCardRoundedIcon />
                        </Stack>
                        <SimCardRoundedIcon sx={{ fontSize: 44, transform: 'rotate(90deg)', opacity: 0.72 }} />
                        <Box>
                            <Typography
                                variant="h6"
                                noWrap
                                sx={{ color: 'inherit', letterSpacing: '0.08em', fontVariantNumeric: 'tabular-nums' }}
                            >
                                {cardDigits}
                            </Typography>
                            <Stack direction="row" justifyContent="space-between" spacing={2} sx={{ mt: 1.2 }}>
                                <Typography variant="caption" noWrap sx={{ opacity: 0.78, textTransform: 'uppercase' }}>
                                    {cardName}
                                </Typography>
                                <Typography variant="caption" noWrap sx={{ opacity: 0.78 }}>
                                    {expirationDate}
                                </Typography>
                            </Stack>
                        </Box>
                    </Box>

                    <Stack spacing={2}>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 112px' }, gap: 1.5 }}>
                            <FormGrid>
                                <FormLabel htmlFor="card-number" required>{t('checkout.cardNumber', 'Card number')}</FormLabel>
                                <OutlinedInput id="card-number" placeholder="0000 0000 0000 0000" required value={value.cardNumber} onChange={handleCardNumberChange} autoComplete="cc-number" inputMode="numeric" aria-invalid={Boolean(errors.cardNumber)} sx={{ borderRadius: '8px' }} />
                                {errors.cardNumber && <FormHelperText error>{errors.cardNumber}</FormHelperText>}
                            </FormGrid>
                            <FormGrid>
                                <FormLabel htmlFor="cvv" required>CVV</FormLabel>
                                <OutlinedInput id="cvv" placeholder="123" required value={value.cvv} onChange={handleCvvChange} autoComplete="cc-csc" inputMode="numeric" aria-invalid={Boolean(errors.cvv)} sx={{ borderRadius: '8px' }} />
                                {errors.cvv && <FormHelperText error>{errors.cvv}</FormHelperText>}
                            </FormGrid>
                        </Box>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 150px' }, gap: 1.5 }}>
                            <FormGrid>
                                <FormLabel htmlFor="card-name" required>{t('checkout.cardName', 'Name')}</FormLabel>
                                <OutlinedInput id="card-name" placeholder="John Smith" required value={value.cardName} onChange={updateField('cardName')} autoComplete="cc-name" aria-invalid={Boolean(errors.cardName)} sx={{ borderRadius: '8px' }} />
                                {errors.cardName && <FormHelperText error>{errors.cardName}</FormHelperText>}
                            </FormGrid>
                            <FormGrid>
                                <FormLabel htmlFor="card-expiration" required>{t('checkout.expirationDate', 'Expiration date')}</FormLabel>
                                <OutlinedInput id="card-expiration" placeholder="MM/YY" required value={value.expirationDate} onChange={handleExpirationDateChange} autoComplete="cc-exp" inputMode="numeric" aria-invalid={Boolean(errors.expirationDate)} sx={{ borderRadius: '8px' }} />
                                {errors.expirationDate && <FormHelperText error>{errors.expirationDate}</FormHelperText>}
                            </FormGrid>
                        </Box>
                        <FormControlLabel
                            control={<Checkbox checked={value.rememberCard} onChange={(event) => onChange({ ...value, rememberCard: event.target.checked })} />}
                            label={t('checkout.rememberCard', 'Remember card preference for next time')}
                        />
                    </Stack>
                </Box>
            )}

            {value.paymentType === 'bankTransfer' && (
                <Box
                    sx={{
                        p: 2.5,
                        borderRadius: '8px',
                        border: `1px solid ${alpha(theme.palette.secondary.main, 0.18)}`,
                        background: alpha(theme.palette.secondary.main, 0.07),
                    }}
                >
                    <Alert severity="warning" icon={<WarningRoundedIcon />} sx={{ mb: 2, borderRadius: '8px' }}>
                        {t('checkout.bankWarning', 'Your order will be processed once we receive the funds.')}
                    </Alert>
                    <Typography variant="subtitle1" fontWeight={900}>{t('checkout.bankAccount', 'Bank account')}</Typography>
                    <Typography variant="body1" color="text.secondary" gutterBottom>
                        {t('checkout.bankInstruction', 'Please transfer the payment to the account below.')}
                    </Typography>
                    <Typography variant="body1"><strong>Bank:</strong> Mastercredit</Typography>
                    <Typography variant="body1"><strong>Account number:</strong> 123456789</Typography>
                    <Typography variant="body1"><strong>Routing number:</strong> 987654321</Typography>
                </Box>
            )}
        </Stack>
    );
}

const PaymentOption = ({ active, icon, title, subtitle, onClick }) => (
    <Card
        elevation={0}
        sx={{
            flex: 1,
            minWidth: 0,
            borderRadius: '8px',
            overflow: 'hidden',
            border: '1px solid',
            borderColor: active ? 'primary.main' : 'divider',
            backgroundColor: active ? 'rgba(31,72,64,0.07)' : 'background.paper',
            boxShadow: 'none',
        }}
    >
        <CardActionArea onClick={onClick}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1.4, minHeight: 72 }}>
                {icon}
                <Box sx={{ minWidth: 0 }}>
                    <Typography fontWeight={900} noWrap>{title}</Typography>
                    <Typography variant="caption" color="text.secondary" noWrap>{subtitle}</Typography>
                </Box>
            </CardContent>
        </CardActionArea>
    </Card>
);

PaymentForm.propTypes = {
    value: PropTypes.object.isRequired,
    onChange: PropTypes.func.isRequired,
    errors: PropTypes.object,
};

PaymentOption.propTypes = {
    active: PropTypes.bool.isRequired,
    icon: PropTypes.node.isRequired,
    title: PropTypes.string.isRequired,
    subtitle: PropTypes.string.isRequired,
    onClick: PropTypes.func.isRequired,
};
