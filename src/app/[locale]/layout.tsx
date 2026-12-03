import React from 'react';
import { notFound } from 'next/navigation';
import { getDir, isLocale, LOCALES, getDictionary } from '@/i18n';
import { MuseumProvider } from '@/store/MuseumContext';
import { SquadProvider } from '@/multiplayer/SquadContext';
import { AppShellProvider } from '@/components/m3/AppShellContext';
import { M3Navigation } from '@/components/m3/M3Navigation';
import { LiveAnnouncer } from '@/components/common/LiveAnnouncer';
import { LocaleHtmlSync } from '@/components/common/LocaleHtmlSync';
import { RotateDevicePrompt } from '@/components/common/RotateDevicePrompt';

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout(props: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  if (!isLocale(locale)) {
    notFound();
  }

  const dir = getDir(locale);
  const dict = getDictionary(locale);

  return (
    <MuseumProvider>
      <SquadProvider locale={locale}>
        <AppShellProvider>
          <LocaleHtmlSync locale={locale} dir={dir} />
          <div dir={dir} lang={locale} className="m3-app-shell">
            <a href="#main-content" className="skip-link visually-hidden">
              {dict.nav.skipToContent}
            </a>
            <M3Navigation locale={locale} dict={dict} />
            <main id="main-content" tabIndex={-1} className="m3-main-viewport flex-1 min-w-0">
              {props.children}
            </main>
            <LiveAnnouncer />
            <RotateDevicePrompt dict={dict} />
          </div>
        </AppShellProvider>
      </SquadProvider>
    </MuseumProvider>
  );
}
