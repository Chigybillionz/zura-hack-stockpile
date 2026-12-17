import { createContext, useContext, useEffect, useState } from 'react';
import englishTranslations from './en';
import { updateLanguage } from '../services/authService';
import { isSupportedLanguage, loadTranslations, supportedLanguages } from './translations';

/**
 * Maps the ids used by LanguageSetting.jsx ("en", "pidgin", "efik", "yo", "ig", "ha")
 * to the dictionary keys in the per-language dictionaries.
 */
export const LANGUAGE_IDS = {
  en: 'English',
  pidgin: 'Pidgin',
  efik: 'Efik',
  yo: 'Yoruba',
  ig: 'Igbo',
  ha: 'Hausa',
};

export const DEFAULT_LANGUAGE = 'English';

export const STORAGE_KEY = 'appLanguage';

/**
 * The language to show for an account.
 * If the account has no saved language, or an unknown one, use English.
 */
export function resolveUserLanguage(userLanguage) {
  return isSupportedLanguage(userLanguage) ? userLanguage : DEFAULT_LANGUAGE;
}

function getInitialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isSupportedLanguage(saved)) return saved;
  } catch {
    // localStorage unavailable (private mode) — fall through to default.
  }
  return DEFAULT_LANGUAGE;
}

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);
  const [dictionary, setDictionary] = useState(englishTranslations);

  useEffect(() => {
    let active = true;
    loadTranslations(language).then((loadedDictionary) => {
      if (active) setDictionary(loadedDictionary);
    });
    return () => {
      active = false;
    };
  }, [language]);

  // Keep the choice across reloads.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // ignore persistence failures
    }
  }, [language]);

  // Listen for language changes triggered by profile load or other tabs
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY && isSupportedLanguage(e.newValue)) {
        setLanguageState(e.newValue);
      }
    };
    const handleCustomChange = (e) => {
      if (isSupportedLanguage(e.detail)) {
        setLanguageState(e.detail);
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('appLanguageChanged', handleCustomChange);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('appLanguageChanged', handleCustomChange);
    };
  }, []);

  const setLanguage = async (lang, syncToBackend = true) => {
    if (!isSupportedLanguage(lang)) return;
    const loadedDictionary = await loadTranslations(lang);
    setDictionary(loadedDictionary);
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore persistence failures
    }

    if (syncToBackend) {
      try {
        const email = localStorage.getItem('email');
        const token = localStorage.getItem('token');
        if (email && token) {
          updateLanguage(email, lang).catch((err) =>
            console.warn('Failed to sync language to backend:', err),
          );
        }
      } catch {
        // ignore background sync errors
      }
    }
  };

  /**
   * t("key") -> translated string.
   * t("key", { count: 3, amount: "₦15,000" }) -> replaces {name} placeholders.
   * Falls back to English, then to the raw key.
   */
  const t = (key, params) => {
    let str = dictionary[key] ?? englishTranslations[key] ?? key;
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        str = str.replaceAll(`{${name}}`, String(value));
      }
    }
    return str;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, supportedLanguages }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
