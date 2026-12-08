import { useEffect, useState } from 'react';
import { SettingsContext } from './settingsContext';
import { copy } from '../data/content';

// Read a saved value from the browser; fall back if it is missing or invalid.
function readSaved(key, fallback, allowed) {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export default function SettingsProvider({ children }) {
  const [lang, setLang] = useState(() => readSaved('bnb-lang', 'ar', ['en', 'ar']));
  const [theme, setTheme] = useState(() => readSaved('bnb-theme', 'dark', ['dark', 'light']));
  const isAr = lang === 'ar';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('bnb-lang', lang);
      localStorage.setItem('bnb-theme', theme);
    } catch {
      // Saving is optional; the site still works if the browser blocks it.
    }
  }, [lang, theme, isAr]);

  const value = { lang, setLang, theme, setTheme, isAr, t: copy[lang] };
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
