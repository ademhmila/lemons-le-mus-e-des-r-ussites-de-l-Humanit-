import type { Locale } from './config';
import type { Dictionary } from './types';
import { fr } from './dictionaries/fr';
import { en } from './dictionaries/en';
import { ar } from './dictionaries/ar';

const dictionaries: Record<Locale, Dictionary> = { fr, en, ar };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? fr;
}

export * from './config';
export * from './types';
