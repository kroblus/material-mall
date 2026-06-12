import { CURRENCY_CODE } from '../config/currency';

export const formatCurrency = (value = 0, language = 'zh-CN') => (
  new Intl.NumberFormat(language || 'zh-CN', {
    style: 'currency',
    currency: CURRENCY_CODE,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0))
);
