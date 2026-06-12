import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const localeRoot = path.resolve('public', 'locales');
const baseLocale = 'en';
const suspiciousValuePattern = /\?{2,}|\uFFFD/;

const readJson = (filePath) => JSON.parse(fs.readFileSync(filePath, 'utf8'));

const flattenKeys = (value, prefix = '', result = []) => {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    Object.entries(value).forEach(([key, nextValue]) => {
      flattenKeys(nextValue, prefix ? `${prefix}.${key}` : key, result);
    });
    return result;
  }
  result.push(prefix);
  return result;
};

const collectSuspiciousValues = (value, prefix = '', result = []) => {
  if (typeof value === 'string') {
    if (suspiciousValuePattern.test(value)) {
      result.push(prefix);
    }
    return result;
  }

  if (Array.isArray(value)) {
    value.forEach((nextValue, index) => {
      collectSuspiciousValues(nextValue, `${prefix}[${index}]`, result);
    });
    return result;
  }

  if (value && typeof value === 'object') {
    Object.entries(value).forEach(([key, nextValue]) => {
      collectSuspiciousValues(nextValue, prefix ? `${prefix}.${key}` : key, result);
    });
  }

  return result;
};

const localeNames = fs.readdirSync(localeRoot)
  .filter((entry) => fs.statSync(path.join(localeRoot, entry)).isDirectory())
  .sort();

if (!localeNames.includes(baseLocale)) {
  console.error(`Base locale "${baseLocale}" was not found in ${localeRoot}`);
  process.exit(1);
}

const loadLocaleKeys = (locale) => {
  const translationPath = path.join(localeRoot, locale, 'translation.json');
  return new Set(flattenKeys(readJson(translationPath)));
};

const baseKeys = loadLocaleKeys(baseLocale);
let failed = false;

localeNames.forEach((locale) => {
  const translationPath = path.join(localeRoot, locale, 'translation.json');
  const translation = readJson(translationPath);
  const keys = new Set(flattenKeys(translation));
  const missing = [...baseKeys].filter((key) => !keys.has(key));
  const extra = [...keys].filter((key) => !baseKeys.has(key));
  const suspiciousValues = collectSuspiciousValues(translation);
  console.log(`${locale}: ${keys.size} keys missing ${missing.length} extra ${extra.length}`);

  if (missing.length || extra.length || suspiciousValues.length) {
    failed = true;
    if (missing.length) {
      console.error(`  missing: ${missing.slice(0, 20).join(', ')}`);
    }
    if (extra.length) {
      console.error(`  extra: ${extra.slice(0, 20).join(', ')}`);
    }
    if (suspiciousValues.length) {
      console.error(`  suspicious values: ${suspiciousValues.slice(0, 20).join(', ')}`);
    }
  }
});

if (failed) {
  process.exit(1);
}
