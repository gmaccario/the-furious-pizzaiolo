import en from './locales/en.json';
import it from './locales/it.json';

const locales = { en, it } as const;
export type Lang = keyof typeof locales;
export type TextKey = keyof typeof en;

export const LANGS = Object.keys(locales) as Lang[];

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

/** Switch to the next available language. */
export function cycleLang(): void {
  setLang(LANGS[(LANGS.indexOf(current) + 1) % LANGS.length]);
}

/**
 * Translate a key, filling {placeholders} from vars.
 * Falls back to English, then to the key itself.
 */
export function t(key: TextKey, vars: Record<string, string | number> = {}): string {
  const table = locales[current] as Partial<Record<TextKey, string>>;
  const text = table[key] ?? en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}
