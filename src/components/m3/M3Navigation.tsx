'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { M3Icon, type M3IconName } from './M3Icon';
import { M3AccessibilityMenu } from './M3AccessibilityMenu';
import { LocaleSwitcher } from '@/components/common/LocaleSwitcher';

interface M3NavigationProps {
  locale: Locale;
  dict: Dictionary;
}

export function M3Navigation({ locale, dict }: M3NavigationProps) {
  const pathname = usePathname();
  const [a11yOpen, setA11yOpen] = useState(false);

  const items: Array<{ href: string; label: string; icon: M3IconName; matchExact?: boolean }> = [
    { href: `/${locale}`, label: dict.nav.museum, icon: 'museum', matchExact: true },
    { href: `/${locale}/timeline`, label: dict.nav.timeline, icon: 'timeline' },
    { href: `/${locale}/defis`, label: dict.nav.defis, icon: 'extension' },
    { href: `/${locale}/credits`, label: dict.nav.credits, icon: 'info' },
  ];

  return (
    <>
      <nav aria-label={dict.nav.primaryLabel} className="m3-nav-rail">
        <div className="flex sm:flex-col items-center justify-around sm:justify-between gap-2 sm:h-full">
          <div className="m3-nav-rail-brand hidden sm:flex flex-col items-center gap-1 pt-1">
            <Link
              href={`/${locale}`}
              className="flex items-center justify-center w-12 h-12 rounded-2xl no-underline font-bold"
              style={{
                backgroundColor: 'var(--md-sys-color-primary-container)',
                color: 'var(--md-sys-color-on-primary-container)',
              }}
              aria-label={dict.brand.name}
            >
              <M3Icon name="sparkle" size={24} />
            </Link>
          </div>

          <ul className="m3-nav-rail-list grid grid-cols-5 sm:flex sm:flex-col items-center justify-around sm:justify-center gap-0.5 sm:gap-3 m-0 p-0 list-none w-full sm:w-auto sm:flex-1">
            {items.map((item) => {
              const active = item.matchExact
                ? pathname === item.href
                : pathname.startsWith(item.href);

              return (
                <li key={item.href} className="min-w-0 w-full sm:w-auto">
                  <Link
                    href={item.href}
                    prefetch={false}
                    aria-current={active ? 'page' : undefined}
                    className="m3-nav-rail-link flex flex-col items-center justify-center gap-1 no-underline rounded-2xl px-1 sm:px-1.5 py-1 min-w-0 sm:min-w-[56px] min-h-[48px] transition-colors"
                    style={{
                      color: active
                        ? 'var(--md-sys-color-on-secondary-container)'
                        : 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    <span
                      className="m3-nav-rail-pill flex items-center justify-center w-11 sm:w-14 h-7 sm:h-8 rounded-full transition-colors"
                      style={{
                        backgroundColor: active
                          ? 'var(--md-sys-color-secondary-container)'
                          : 'transparent',
                      }}
                    >
                      <M3Icon name={item.icon} size={20} />
                    </span>
                    <span className="m3-label-medium !text-[10px] sm:!text-[11px] text-center leading-tight max-w-full truncate">
                      {item.label}
                    </span>
                  </Link>
                </li>
              );
            })}

            <li className="sm:hidden min-w-0 w-full">
              <button
                type="button"
                aria-expanded={a11yOpen}
                aria-controls="a11y-panel"
                onClick={() => setA11yOpen((v) => !v)}
                className="flex flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1 min-w-0 w-full min-h-[48px] bg-transparent border-0 cursor-pointer"
                style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
              >
                <span className="flex items-center justify-center w-11 h-7 rounded-full">
                  <M3Icon name="accessibility" size={20} />
                </span>
                <span className="m3-label-medium !text-[11px] leading-tight max-w-full truncate">
                  {dict.nav.accessibility}
                </span>
              </button>
            </li>
          </ul>

          <div className="m3-nav-rail-footer hidden sm:flex flex-col items-center gap-3 pb-1">
            <LocaleSwitcher currentLocale={locale} compact />
            <button
              type="button"
              aria-expanded={a11yOpen}
              aria-controls="a11y-panel"
              aria-label={dict.nav.accessibility}
              onClick={() => setA11yOpen((v) => !v)}
              className="m3-btn m3-btn--tonal !min-w-[42px] !min-h-[42px] sm:!min-w-[48px] sm:!min-h-[48px] !p-0 rounded-2xl"
            >
              <M3Icon name="accessibility" size={22} />
            </button>
          </div>
        </div>
      </nav>

      <M3AccessibilityMenu open={a11yOpen} onClose={() => setA11yOpen(false)} dict={dict} />
    </>
  );
}
