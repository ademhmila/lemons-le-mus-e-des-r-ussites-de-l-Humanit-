'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LOCALES, LOCALE_LABELS, type Locale } from '@/i18n/config';

export function LocaleSwitcher({
  currentLocale,
  compact = false,
}: {
  currentLocale: Locale;
  compact?: boolean;
}) {
  const pathname = usePathname() || `/${currentLocale}`;

  const getTargetHref = (target: Locale) => {
    const segments = pathname.split('/');
    if (segments.length > 1 && (LOCALES as readonly string[]).includes(segments[1])) {
      segments[1] = target;
      return segments.join('/') || `/${target}`;
    }
    return `/${target}`;
  };

  return (
    <div
      className={`inline-flex ${compact ? 'flex-col' : 'flex-row'} gap-1 p-1 rounded-2xl`}
      style={{
        backgroundColor: 'var(--md-sys-color-surface-container-high)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
      role="group"
      aria-label="Language"
    >
      {LOCALES.map((loc) => {
        const active = loc === currentLocale;
        return (
          <Link
            key={loc}
            href={getTargetHref(loc)}
            prefetch={false}
            hrefLang={loc}
            lang={loc}
            aria-current={active ? 'true' : undefined}
            className="no-underline rounded-xl px-2.5 py-1.5 text-center m3-label-medium transition-colors min-w-[38px]"
            style={{
              backgroundColor: active ? 'var(--md-sys-color-primary)' : 'transparent',
              color: active
                ? 'var(--md-sys-color-on-primary)'
                : 'var(--md-sys-color-on-surface-variant)',
            }}
          >
            {LOCALE_LABELS[loc].code}
          </Link>
        );
      })}
    </div>
  );
}
