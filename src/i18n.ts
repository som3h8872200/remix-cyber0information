import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './locales/ar.json';
import en from './locales/en.json';

const STORAGE_KEY_LANG = 'cyber0_lang_v1';

export function getSavedLanguage(): 'ar' | 'en' {
  if (typeof window === 'undefined') return 'ar';
  try {
    const saved = localStorage.getItem(STORAGE_KEY_LANG);
    return saved === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export function applyLanguageToDocument(lang: 'ar' | 'en') {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

export function setAppLanguage(lang: 'ar' | 'en') {
  try {
    localStorage.setItem(STORAGE_KEY_LANG, lang);
  } catch {
    // ignore storage errors
  }
  applyLanguageToDocument(lang);
  i18n.changeLanguage(lang);
}

const initialLang = getSavedLanguage();
applyLanguageToDocument(initialLang);

i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: initialLang,
  fallbackLng: 'ar',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
