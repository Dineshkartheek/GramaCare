import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import hi from './locales/hi.json';
import te from './locales/te.json';

// Adding a language later = drop a new JSON file here + add it to this map.
export const languages = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'te', label: 'తెలుగు' },
];

const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('gramacare.language') : null;

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
    te: { translation: te },
  },
  lng: languages.some((item) => item.code === saved) ? saved : 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React already escapes values
});

function applyDocumentLanguage(lng) {
  localStorage.setItem('gramacare.language', lng);
  document.documentElement.lang = lng;
  // Keep the browser tab and screen-reader language in sync with the UI.
  document.title = `${i18n.t('common.appName')} — ${i18n.t('common.tagline')}`;
}

i18n.on('languageChanged', applyDocumentLanguage);
applyDocumentLanguage(i18n.language);

export default i18n;
