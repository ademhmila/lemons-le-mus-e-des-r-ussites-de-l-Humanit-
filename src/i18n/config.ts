export const LOCALES = ['fr', 'en', 'ar'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'fr';

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function getDir(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export const LOCALE_LABELS: Record<Locale, { code: string; native: string }> = {
  fr: { code: 'FR', native: 'Français' },
  en: { code: 'EN', native: 'English' },
  ar: { code: 'AR', native: 'العربية' },
};
