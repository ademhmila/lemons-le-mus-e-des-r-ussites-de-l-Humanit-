'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useArcadeSlots } from '@/arcade/useArcadeSlots';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { M3Icon } from '@/components/m3/M3Icon';
import { M3Button } from '@/components/m3/M3Button';
import { LocaleSwitcher } from '@/components/common/LocaleSwitcher';
import { AtariArcadeModal } from './AtariArcadeModal';

export function ArcadeHubClient({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const { slots, setSlots } = useArcadeSlots();
  const [activeSlug, setActiveSlug] = useState<string | null>(null);

  return (
    <div className="m3-subpage-wrap max-w-6xl mx-auto px-4 sm:px-8 py-8 pb-16">
      <header className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <p className="m3-label-large mb-1" style={{ color: 'var(--md-sys-color-tertiary)' }}>
            {dict.brand.name} • {dict.brand.edition}
          </p>
          <h1 className="m3-display-medium m-0">{dict.defis.hubTitle}</h1>
          <p className="m3-body-large opacity-85 mt-2 mb-0 max-w-2xl">{dict.defis.hubSubtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <LocaleSwitcher currentLocale={locale} />
          <Link href={`/${locale}`} className="m3-btn m3-btn--tonal m3-label-large no-underline">
            {dict.defis.backToMuseum}
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
        {slots.map((slotCfg) => (
          <article
            key={slotCfg.slug}
            className="m3-surface-card m3-card-interactive p-6 flex flex-col justify-between gap-5"
            style={{ borderTop: `5px solid ${slotCfg.accentColor}` }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span
                  className="flex items-center justify-center w-11 h-11 rounded-2xl chronos-accent-ink"
                  style={
                    {
                      backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                      '--chronos-accent': slotCfg.accentColor,
                    } as React.CSSProperties
                  }
                >
                  <M3Icon name={slotCfg.icon} size={24} />
                </span>
                <span
                  className="px-3 py-1 rounded-full m3-label-medium"
                  style={{
                    backgroundColor:
                      slotCfg.status === 'online'
                        ? 'var(--md-sys-color-secondary-container)'
                        : 'var(--md-sys-color-surface-container-highest)',
                    color:
                      slotCfg.status === 'online'
                        ? 'var(--md-sys-color-on-secondary-container)'
                        : 'var(--md-sys-color-on-surface-variant)',
                  }}
                >
                  {dict.defis.slotLabel} #{slotCfg.slot} •{' '}
                  {slotCfg.status === 'online' ? dict.defis.statusActive : dict.defis.statusPlaceholder}
                </span>
              </div>

              <h2 className="m3-title-large m-0 mb-2">{slotCfg.title[locale]}</h2>
              <p className="m3-body-medium opacity-85 m-0">{slotCfg.subtitle[locale]}</p>
              {slotCfg.vercelUrl ? (
                <p className="m3-label-medium opacity-70 mt-2 mb-0 truncate" dir="ltr">
                  {slotCfg.vercelUrl}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              <M3Button
                variant="filled"
                icon="sports_esports"
                onClick={() => setActiveSlug(slotCfg.slug)}
                className="flex-1"
              >
                {dict.defis.openDefi}
              </M3Button>
              <Link
                href={`/${locale}/defis/${slotCfg.slug}`}
                className="m3-btn m3-btn--outlined m3-label-large no-underline"
                aria-label={`${dict.defis.openDefi} #${slotCfg.slot}`}
              >
                <M3Icon name="open_in_new" size={18} />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <section className="m3-surface-card p-6">
        <h2 className="m3-title-large m-0 mb-3">{dict.defis.dropInTitle}</h2>
        <ol className="flex flex-col gap-2 m-0 ps-5 m3-body-large opacity-90">
          {dict.defis.dropInSteps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </section>

      <AtariArcadeModal
        open={activeSlug !== null}
        slots={slots}
        activeSlug={activeSlug}
        locale={locale}
        dict={dict}
        onSelectSlot={(slug) => setActiveSlug(slug)}
        onSlotsUpdated={setSlots}
        onClose={() => setActiveSlug(null)}
      />
    </div>
  );
}
