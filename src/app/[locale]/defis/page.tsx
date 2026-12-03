import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary, isLocale } from '@/i18n';
import { DEFI_PLUGINS } from '@/defis/registry.generated';
import { M3Icon } from '@/components/m3/M3Icon';
import { LocaleSwitcher } from '@/components/common/LocaleSwitcher';

export default async function DefisHubPage(props: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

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
        {DEFI_PLUGINS.map((plugin) => (
          <article
            key={plugin.slug}
            className="m3-surface-card m3-card-interactive p-6 flex flex-col justify-between gap-5"
            style={{ borderTop: `5px solid ${plugin.portalColor}` }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span
                  className="flex items-center justify-center w-11 h-11 rounded-2xl"
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                    color: plugin.portalColor,
                  }}
                >
                  <M3Icon name={plugin.icon} size={24} />
                </span>
                <span
                  className="px-3 py-1 rounded-full m3-label-medium"
                  style={{
                    backgroundColor:
                      plugin.status === 'active'
                        ? 'var(--md-sys-color-secondary-container)'
                        : 'var(--md-sys-color-surface-container-highest)',
                    color:
                      plugin.status === 'active'
                        ? 'var(--md-sys-color-on-secondary-container)'
                        : 'var(--md-sys-color-on-surface-variant)',
                  }}
                >
                  {dict.defis.slotLabel} #{plugin.slot} •{' '}
                  {plugin.status === 'active'
                    ? dict.defis.statusActive
                    : dict.defis.statusPlaceholder}
                </span>
              </div>

              <h2 className="m3-title-large m-0 mb-2">{plugin.title[locale]}</h2>
              <p className="m3-body-medium opacity-85 m-0">{plugin.subtitle[locale]}</p>
            </div>

            <Link
              href={`/${locale}/defis/${plugin.slug}`}
              className="m3-btn m3-btn--filled m3-label-large no-underline"
            >
              {dict.defis.openDefi}
            </Link>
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
    </div>
  );
}
