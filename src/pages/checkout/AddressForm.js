import * as React from 'react';
import PropTypes from 'prop-types';

import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import Grid from '@mui/material/Grid';
import OutlinedInput from '@mui/material/OutlinedInput';
import { styled } from '@mui/system';
import { useTranslation } from 'react-i18next';

const FormGrid = styled(Grid)(() => ({
    display: 'flex',
    flexDirection: 'column',
}));

export default function AddressForm({ value, onChange, errors = {} }) {
    const { t } = useTranslation();

    const updateField = (field) => (event) => {
        const nextValue = field === 'saveAddress' ? event.target.checked : event.target.value;
        onChange({ ...value, [field]: nextValue });
    };

    return (
        <Grid container spacing={3}>
            <FormGrid item xs={12} md={6}>
                <FormLabel htmlFor="firstName" required>{t('signup.firstName', 'First name')}</FormLabel>
                <OutlinedInput id="firstName" value={value.firstName} onChange={updateField('firstName')} autoComplete="given-name" aria-invalid={Boolean(errors.firstName)} placeholder="John" required sx={{ borderRadius: '8px' }} />
                {errors.firstName && <FormHelperText error>{errors.firstName}</FormHelperText>}
            </FormGrid>
            <FormGrid item xs={12} md={6}>
                <FormLabel htmlFor="lastName" required>{t('signup.lastName', 'Last name')}</FormLabel>
                <OutlinedInput id="lastName" value={value.lastName} onChange={updateField('lastName')} autoComplete="family-name" aria-invalid={Boolean(errors.lastName)} placeholder="Snow" required sx={{ borderRadius: '8px' }} />
                {errors.lastName && <FormHelperText error>{errors.lastName}</FormHelperText>}
            </FormGrid>
            <FormGrid item xs={12}>
                <FormLabel htmlFor="address1" required>{t('checkout.addressLine1', 'Address line 1')}</FormLabel>
                <OutlinedInput id="address1" value={value.address1} onChange={updateField('address1')} autoComplete="address-line1" aria-invalid={Boolean(errors.address1)} placeholder="Street name and number" required sx={{ borderRadius: '8px' }} />
                {errors.address1 && <FormHelperText error>{errors.address1}</FormHelperText>}
            </FormGrid>
            <FormGrid item xs={12}>
                <FormLabel htmlFor="address2">{t('checkout.addressLine2', 'Address line 2')}</FormLabel>
                <OutlinedInput id="address2" value={value.address2} onChange={updateField('address2')} autoComplete="address-line2" placeholder="Apartment, suite, unit, etc. (optional)" sx={{ borderRadius: '8px' }} />
            </FormGrid>
            <FormGrid item xs={6}>
                <FormLabel htmlFor="city" required>{t('checkout.city', 'City')}</FormLabel>
                <OutlinedInput id="city" value={value.city} onChange={updateField('city')} autoComplete="address-level2" aria-invalid={Boolean(errors.city)} placeholder="New York" required sx={{ borderRadius: '8px' }} />
                {errors.city && <FormHelperText error>{errors.city}</FormHelperText>}
            </FormGrid>
            <FormGrid item xs={6}>
                <FormLabel htmlFor="state" required>{t('checkout.state', 'State')}</FormLabel>
                <OutlinedInput id="state" value={value.state} onChange={updateField('state')} autoComplete="address-level1" aria-invalid={Boolean(errors.state)} placeholder="NY" required sx={{ borderRadius: '8px' }} />
                {errors.state && <FormHelperText error>{errors.state}</FormHelperText>}
            </FormGrid>
            <FormGrid item xs={6}>
                <FormLabel htmlFor="zip" required>{t('checkout.zip', 'Zip / Postal code')}</FormLabel>
                <OutlinedInput id="zip" value={value.zip} onChange={updateField('zip')} autoComplete="postal-code" inputMode="numeric" aria-invalid={Boolean(errors.zip)} placeholder="12345" required sx={{ borderRadius: '8px' }} />
                {errors.zip && <FormHelperText error>{errors.zip}</FormHelperText>}
            </FormGrid>
            <FormGrid item xs={6}>
                <FormLabel htmlFor="country" required>{t('checkout.country', 'Country')}</FormLabel>
                <OutlinedInput id="country" value={value.country} onChange={updateField('country')} autoComplete="country-name" aria-invalid={Boolean(errors.country)} placeholder="United States" required sx={{ borderRadius: '8px' }} />
                {errors.country && <FormHelperText error>{errors.country}</FormHelperText>}
            </FormGrid>
            <FormGrid item xs={12}>
                <FormControlLabel
                    control={<Checkbox checked={value.saveAddress} onChange={updateField('saveAddress')} />}
                    label={t('checkout.saveAddress', 'Save this address to my profile')}
                />
            </FormGrid>
        </Grid>
    );
}

AddressForm.propTypes = {
    value: PropTypes.object.isRequired,
    onChange: PropTypes.func.isRequired,
    errors: PropTypes.object,
};
