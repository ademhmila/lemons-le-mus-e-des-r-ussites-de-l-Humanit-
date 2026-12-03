'use client';

import { useEffect } from 'react';
import type { Locale } from '@/i18n/config';

export function LocaleHtmlSync({
  locale,
  dir,
}: {
  locale: Locale;
  dir: 'ltr' | 'rtl';
}) {
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  return null;
}
