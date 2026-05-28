import { CURRENCY_SYMBOLS, FIXED_EXCHANGE_RATES } from '../constants/currency';

export const getLocaleKey = (language = 'en') => language.split('-')[0] || 'en';

export const formatCurrency = (value = 0, language = 'en') => {
  const localeKey = getLocaleKey(language);
  const rate = FIXED_EXCHANGE_RATES[localeKey] || 1;
  const symbol = CURRENCY_SYMBOLS[localeKey] || '$';
  const amount = Number(value || 0) * rate;

  return `${symbol} ${amount.toLocaleString(localeKey, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};
