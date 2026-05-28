import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import Backend from 'i18next-http-backend';
import { FIXED_EXCHANGE_RATES, CURRENCY_SYMBOLS } from './constants/currency';

i18n
  .use(Backend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    debug: false,
    supportedLngs: ['en', 'zh', 'ru'],
    interpolation: {
      escapeValue: false,
      format: (value, format, lng) => {
        if (format === 'currency') {
          // 获取当前语言的汇率和符号
          const rate = FIXED_EXCHANGE_RATES[lng] || 1;
          const symbol = CURRENCY_SYMBOLS[lng] || '$';
          
          // 换算金额并保留两位小数
          const converted = Number(value || 0) * rate;
          
          // 添加货币符号和千位分隔符
          return `${symbol} ${converted.toLocaleString(lng, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`;
        }
        return value;
      },
    },
    backend: {
      loadPath: '/locales/{{lng}}/{{ns}}.json',
    },

  });

export default i18n;
