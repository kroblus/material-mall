import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import Backend from 'i18next-http-backend';
import { formatCurrency } from './shared/lib/formatCurrency';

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
      format: (value, format, language) => (
        format === 'currency' ? formatCurrency(value, language) : value
      ),
    },
    backend: {
      loadPath: '/locales/{{lng}}/{{ns}}.json',
    },
  });

export default i18n;
