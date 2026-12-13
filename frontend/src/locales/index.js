import en from './en';
import mr from './mr';
import hi from './hi';
import gu from './gu';
import ta from './ta';
import te from './te';

export const LOCALES = { en, mr, hi, gu, ta, te };

export const LANGUAGE_LIST = [
  { code: 'en', label: 'English' },
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు' },
];

export function getLocale(lang) {
  return LOCALES[lang] || LOCALES.en;
}
