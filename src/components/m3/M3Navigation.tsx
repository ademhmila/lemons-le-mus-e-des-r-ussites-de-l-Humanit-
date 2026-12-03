'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { M3Icon, type M3IconName } from './M3Icon';
import { M3SettingsSheet } from './M3SettingsSheet';
import { useAppShell } from './AppShellContext';
import { LocaleSwitcher } from '@/components/common/LocaleSwitcher';

interface M3NavigationProps {
  locale: Locale;
  dict: Dictionary;
}

/**
 * Adaptive navigation:
 * - Tablet/Desktop (>=600px): sticky M3 Navigation Rail that the visitor can hide.
 * - Phones, or when the rail is hidden: a floating Menu button opening a swipeable
 *   modal navigation drawer (native <dialog> + CSS scroll-snap).
 */
export function M3Navigation({ locale, dict }: M3NavigationProps) {
  const pathname = usePathname();
  const { railCollapsed, setRailCollapsed, openSettings } = useAppShell();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const openBtnRef = useRef<HTMLButtonElement>(null);

  const items: Array<{ href: string; label: string; icon: M3IconName; matchExact?: boolean }> = [
    { href: `/${locale}`, label: dict.nav.museum, icon: 'museum', matchExact: true },
    { href: `/${locale}/timeline`, label: dict.nav.timeline, icon: 'timeline' },
    { href: `/${locale}/defis`, label: dict.nav.defis, icon: 'extension' },
    { href: `/${locale}/credits`, label: dict.nav.credits, icon: 'info' },
  ];
  const isActive = (item: (typeof items)[number]) =>
    item.matchExact ? pathname === item.href : pathname.startsWith(item.href);

  // Closed scroll position: in RTL the scroller's inline start is on the right,
  // so the spacer stop is reached with a negative scrollLeft.
  const closedLeft = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return 0;
    const rtl = getComputedStyle(scroller).direction === 'rtl';
    return rtl ? -scroller.offsetWidth : scroller.offsetWidth;
  }, []);

  const openDrawer = useCallback(async () => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !scroller || drawer.open) return;
    drawer.showModal();
    if (!CSS.supports('scroll-initial-target', 'nearest')) {
      scroller.scrollTo({ left: closedLeft(), behavior: 'instant' as ScrollBehavior });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    scroller.scrollTo({ left: 0, behavior: 'auto' });
  }, [closedLeft]);

  const closeDrawer = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollTo({ left: closedLeft(), behavior: 'auto' });
  }, [closedLeft]);

  // IntersectionObserver is the single source of truth for open/closed state.
  useEffect(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!drawer || !scroller || !sheet) return;

    const visibleThreshold = 1 / window.innerWidth;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry || !drawer.open) return;
        if (entry.intersectionRatio < visibleThreshold) {
          drawer.close();
          openBtnRef.current?.setAttribute('aria-expanded', 'false');
        }
        if (entry.intersectionRatio === 1) openBtnRef.current?.setAttribute('aria-expanded', 'true');
      },
      { root: drawer, threshold: [visibleThreshold, 1] },
    );
    observer.observe(sheet);

    const onClick = (e: MouseEvent) => {
      if (!sheet.contains(e.target as Node)) closeDrawer();
    };
    const onCancel = (e: Event) => {
      if (e.cancelable) {
        e.preventDefault();
        closeDrawer();
      }
    };
    const supportsTimeline = CSS.supports('animation-timeline: scroll()');
    const onScroll = () => {
      const ratio = 1 - Math.abs(scroller.scrollLeft) / Math.max(1, sheet.offsetWidth);
      drawer.style.setProperty('--drawer-backdrop', String(Math.max(0, Math.min(1, ratio))));
    };
    drawer.addEventListener('click', onClick);
    drawer.addEventListener('cancel', onCancel);
    if (!supportsTimeline) scroller.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      drawer.removeEventListener('click', onClick);
      drawer.removeEventListener('cancel', onCancel);
      scroller.removeEventListener('scroll', onScroll);
    };
  }, [closeDrawer]);

  // Close the drawer after a route change.
  useEffect(() => {
    if (drawerRef.current?.open) closeDrawer();
  }, [pathname, closeDrawer]);

  return (
    <>
      {/* Tablet / Desktop rail */}
      <nav aria-label={dict.nav.primaryLabel} className="m3-nav-rail">
        <div className="flex flex-col items-center justify-between gap-2 h-full">
          <div className="flex flex-col items-center gap-1.5 pt-1">
            <div className="m3-nav-rail-brand flex flex-col items-center">
              <Link
                href={`/${locale}`}
                prefetch={false}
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
            <button
              type="button"
              aria-label={dict.ui.navCollapse}
              title={dict.ui.navCollapse}
              onClick={() => setRailCollapsed(true)}
              className="m3-btn m3-btn--text !min-w-[44px] !min-h-[34px] !p-0 rounded-xl opacity-80"
            >
              <M3Icon name="menu_open" size={20} className="rtl:-scale-x-100" />
            </button>
          </div>

          <ul className="m3-nav-rail-list flex flex-col items-center justify-center gap-3 m-0 p-0 list-none flex-1">
            {items.map((item) => {
              const active = isActive(item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch={false}
                    aria-current={active ? 'page' : undefined}
                    className="m3-nav-rail-link flex flex-col items-center justify-center gap-1 no-underline rounded-2xl px-1.5 py-1 min-w-[56px] min-h-[48px] transition-colors"
                    style={{
                      color: active ? 'var(--md-sys-color-on-secondary-container)' : 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    <span
                      className="m3-nav-rail-pill flex items-center justify-center w-14 h-8 rounded-full transition-colors"
                      style={{ backgroundColor: active ? 'var(--md-sys-color-secondary-container)' : 'transparent' }}
                    >
                      <M3Icon name={item.icon} size={20} />
                    </span>
                    <span className="m3-label-medium !text-[11px] text-center leading-tight max-w-[72px] truncate">
                      {item.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="m3-nav-rail-footer flex flex-col items-center gap-2.5 pb-1">
            <LocaleSwitcher currentLocale={locale} compact />
            <button
              type="button"
              aria-label={dict.ui.settingsBtn}
              title={dict.ui.settingsBtn}
              onClick={openSettings}
              className="m3-btn m3-btn--tonal !min-w-[48px] !min-h-[48px] !p-0 rounded-2xl"
            >
              <M3Icon name="settings" size={22} />
            </button>
          </div>
        </div>
      </nav>

      {/* Floating Menu button (phones, or when the rail is hidden) */}
      <button
        ref={openBtnRef}
        type="button"
        className="m3-menu-fab m3-btn m3-btn--elevated !p-0"
        aria-label={dict.ui.menuBtn}
        aria-expanded="false"
        aria-controls="nav-drawer"
        onClick={openDrawer}
      >
        <M3Icon name="menu" size={24} />
      </button>

      {/* Swipeable navigation drawer */}
      <dialog ref={drawerRef} id="nav-drawer" className="m3-drawer" aria-label={dict.nav.primaryLabel}>
        <div ref={scrollerRef} className="m3-drawer-scroller">
          <nav ref={sheetRef} className="m3-drawer-sheet">
            <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2">
              <span className="flex items-center gap-2.5">
                <span
                  className="flex items-center justify-center w-10 h-10 rounded-xl"
                  style={{
                    backgroundColor: 'var(--md-sys-color-primary-container)',
                    color: 'var(--md-sys-color-on-primary-container)',
                  }}
                  aria-hidden="true"
                >
                  <M3Icon name="sparkle" size={22} />
                </span>
                <span className="m3-title-medium">{dict.brand.name}</span>
              </span>
              <button
                type="button"
                autoFocus
                aria-label={dict.ui.closeMenu}
                onClick={closeDrawer}
                className="m3-btn m3-btn--text !min-w-[44px] !min-h-[44px] !p-0 rounded-full"
              >
                <M3Icon name="close" size={22} />
              </button>
            </div>

            <ul className="m-0 px-3 py-2 list-none flex flex-col gap-1">
              {items.map((item) => {
                const active = isActive(item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      prefetch={false}
                      aria-current={active ? 'page' : undefined}
                      onClick={closeDrawer}
                      className="flex items-center gap-3 px-4 min-h-[52px] rounded-full no-underline m3-label-large"
                      style={{
                        backgroundColor: active ? 'var(--md-sys-color-secondary-container)' : 'transparent',
                        color: active ? 'var(--md-sys-color-on-secondary-container)' : 'var(--md-sys-color-on-surface-variant)',
                      }}
                    >
                      <M3Icon name={item.icon} size={22} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div
              className="mt-auto flex flex-col gap-2 px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]"
              style={{ borderTop: '1px solid var(--md-sys-color-outline-variant)' }}
            >
              <LocaleSwitcher currentLocale={locale} />
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  openSettings();
                }}
                className="m3-btn m3-btn--tonal justify-start"
              >
                <M3Icon name="settings" size={20} />
                {dict.ui.settingsBtn}
              </button>
              {railCollapsed ? (
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    setRailCollapsed(false);
                  }}
                  className="m3-drawer-rail-restore m3-btn m3-btn--text justify-start"
                >
                  <M3Icon name="menu_open" size={20} className="ltr:-scale-x-100" />
                  {dict.ui.navExpand}
                </button>
              ) : null}
            </div>
          </nav>
        </div>
      </dialog>

      <M3SettingsSheet locale={locale} dict={dict} />
    </>
  );
}
