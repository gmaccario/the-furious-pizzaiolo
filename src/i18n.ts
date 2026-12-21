import en from './locales/en.json';
import it from './locales/it.json';

const locales = { en, it } as const;
export type Lang = keyof typeof locales;
export type TextKey = keyof typeof en;

const STORAGE_KEY = 'lang';
let current: Lang = detect();

function detect(): Lang {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  const saved = fromUrl ?? localStorage.getItem(STORAGE_KEY);
  return saved && saved in locales ? (saved as Lang) : 'en';
}

export function setLang(lang: Lang): void {
  current = lang;
  localStorage.setItem(STORAGE_KEY, lang);
}

export function getLang(): Lang {
  return current;
}

/** Translate a key; falls back to English, then to the key itself. */
export function t(key: TextKey): string {
  const table = locales[current] as Partial<Record<TextKey, string>>;
  return table[key] ?? en[key] ?? key;
}
