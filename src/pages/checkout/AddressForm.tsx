import type { ChangeEvent } from 'react';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import Grid from '@mui/material/Grid';
import OutlinedInput from '@mui/material/OutlinedInput';
import { styled } from '@mui/system';
import { useTranslation } from 'react-i18next';
import type { AddressFormErrors, AddressFormValue } from './types';

const FormGrid = styled(Grid)(() => ({
  display: 'flex',
  flexDirection: 'column',
}));

type TextAddressField = Exclude<keyof AddressFormValue, 'saveAddress'>;

interface AddressFormProps {
  value: AddressFormValue;
  onChange: (nextValue: AddressFormValue) => void;
  errors?: AddressFormErrors;
}

export default function AddressForm({ value, onChange, errors = {} }: AddressFormProps) {
  const { t } = useTranslation();

  const updateField = (field: TextAddressField) => (event: ChangeEvent<HTMLInputElement>) => {
    onChange({ ...value, [field]: event.target.value });
  };

  const updateSaveAddress = (event: ChangeEvent<HTMLInputElement>) => {
    onChange({ ...value, saveAddress: event.target.checked });
  };

  return (
    <Grid container spacing={3}>
      <FormGrid item xs={12} md={6}>
        <FormLabel htmlFor="firstName" required>{t('signup.firstName', 'First name')}</FormLabel>
        <OutlinedInput
          id="firstName"
          value={value.firstName}
          onChange={updateField('firstName')}
          autoComplete="given-name"
          aria-invalid={Boolean(errors.firstName)}
          placeholder="John"
          required
          sx={{ borderRadius: '8px' }}
        />
        {errors.firstName ? <FormHelperText error>{errors.firstName}</FormHelperText> : null}
      </FormGrid>
      <FormGrid item xs={12} md={6}>
        <FormLabel htmlFor="lastName" required>{t('signup.lastName', 'Last name')}</FormLabel>
        <OutlinedInput
          id="lastName"
          value={value.lastName}
          onChange={updateField('lastName')}
          autoComplete="family-name"
          aria-invalid={Boolean(errors.lastName)}
          placeholder="Snow"
          required
          sx={{ borderRadius: '8px' }}
        />
        {errors.lastName ? <FormHelperText error>{errors.lastName}</FormHelperText> : null}
      </FormGrid>
      <FormGrid item xs={12}>
        <FormLabel htmlFor="address1" required>{t('checkout.addressLine1', 'Address line 1')}</FormLabel>
        <OutlinedInput
          id="address1"
          value={value.address1}
          onChange={updateField('address1')}
          autoComplete="address-line1"
          aria-invalid={Boolean(errors.address1)}
          placeholder="Street name and number"
          required
          sx={{ borderRadius: '8px' }}
        />
        {errors.address1 ? <FormHelperText error>{errors.address1}</FormHelperText> : null}
      </FormGrid>
      <FormGrid item xs={12}>
        <FormLabel htmlFor="address2">{t('checkout.addressLine2', 'Address line 2')}</FormLabel>
        <OutlinedInput
          id="address2"
          value={value.address2}
          onChange={updateField('address2')}
          autoComplete="address-line2"
          placeholder="Apartment, suite, unit, etc. (optional)"
          sx={{ borderRadius: '8px' }}
        />
      </FormGrid>
      <FormGrid item xs={6}>
        <FormLabel htmlFor="city" required>{t('checkout.city', 'City')}</FormLabel>
        <OutlinedInput
          id="city"
          value={value.city}
          onChange={updateField('city')}
          autoComplete="address-level2"
          aria-invalid={Boolean(errors.city)}
          placeholder="New York"
          required
          sx={{ borderRadius: '8px' }}
        />
        {errors.city ? <FormHelperText error>{errors.city}</FormHelperText> : null}
      </FormGrid>
      <FormGrid item xs={6}>
        <FormLabel htmlFor="state" required>{t('checkout.state', 'State')}</FormLabel>
        <OutlinedInput
          id="state"
          value={value.state}
          onChange={updateField('state')}
          autoComplete="address-level1"
          aria-invalid={Boolean(errors.state)}
          placeholder="NY"
          required
          sx={{ borderRadius: '8px' }}
        />
        {errors.state ? <FormHelperText error>{errors.state}</FormHelperText> : null}
      </FormGrid>
      <FormGrid item xs={6}>
        <FormLabel htmlFor="zip" required>{t('checkout.zip', 'Zip / Postal code')}</FormLabel>
        <OutlinedInput
          id="zip"
          value={value.zip}
          onChange={updateField('zip')}
          autoComplete="postal-code"
          inputMode="numeric"
          aria-invalid={Boolean(errors.zip)}
          placeholder="12345"
          required
          sx={{ borderRadius: '8px' }}
        />
        {errors.zip ? <FormHelperText error>{errors.zip}</FormHelperText> : null}
      </FormGrid>
      <FormGrid item xs={6}>
        <FormLabel htmlFor="country" required>{t('checkout.country', 'Country')}</FormLabel>
        <OutlinedInput
          id="country"
          value={value.country}
          onChange={updateField('country')}
          autoComplete="country-name"
          aria-invalid={Boolean(errors.country)}
          placeholder="United States"
          required
          sx={{ borderRadius: '8px' }}
        />
        {errors.country ? <FormHelperText error>{errors.country}</FormHelperText> : null}
      </FormGrid>
      <FormGrid item xs={12}>
        <FormControlLabel
          control={<Checkbox checked={value.saveAddress} onChange={updateSaveAddress} />}
          label={t('checkout.saveAddress', 'Save this address to my profile')}
        />
      </FormGrid>
    </Grid>
  );
}
