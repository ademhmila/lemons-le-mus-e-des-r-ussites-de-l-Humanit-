import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary, isLocale } from '@/i18n';
import { EXHIBITS } from '@/data/exhibits';
import { getHallById } from '@/data/halls';
import { LocaleSwitcher } from '@/components/common/LocaleSwitcher';

export default async function TimelinePage(props: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const sorted = [...EXHIBITS].sort((a, b) => a.year - b.year);

  return (
    <div className="m3-subpage-wrap max-w-5xl mx-auto px-4 sm:px-8 py-8 pb-16">
      <header className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <p className="m3-label-large mb-1" style={{ color: 'var(--md-sys-color-tertiary)' }}>
            {dict.brand.edition}
          </p>
          <h1 className="m3-display-medium m-0">{dict.timeline.title}</h1>
          <p className="m3-body-large opacity-85 mt-2 mb-0 max-w-2xl">{dict.timeline.subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <LocaleSwitcher currentLocale={locale} />
          <Link href={`/${locale}`} className="m3-btn m3-btn--filled m3-label-large no-underline">
            {dict.timeline.backToMuseum}
          </Link>
        </div>
      </header>

      <ol className="relative flex flex-col gap-5 m-0 p-0 list-none border-s-2 ps-6" style={{ borderColor: 'var(--md-sys-color-outline-variant)' }}>
        {sorted.map((item) => {
          const hall = getHallById(item.hallId);
          return (
            <li key={item.id} className="relative">
              <span
                aria-hidden="true"
                className="absolute -start-[33px] top-6 w-4 h-4 rounded-full border-2"
                style={{
                  backgroundColor: item.accentColor,
                  borderColor: 'var(--md-sys-color-surface)',
                }}
              />
              <article
                className="m3-surface-card m3-card-interactive p-5"
                style={{ borderInlineStart: `5px solid ${item.accentColor}` }}
              >
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span
                    className="px-3 py-0.5 rounded-full m3-label-large"
                    style={{
                      backgroundColor: 'var(--md-sys-color-primary-container)',
                      color: 'var(--md-sys-color-on-primary-container)',
                    }}
                  >
                    {item.year}
                  </span>
                  <span className="m3-label-medium opacity-80">
                    {item.era === 'future' ? dict.timeline.eraFuture : dict.timeline.eraArchive}
                  </span>
                  {hall ? (
                    <span
                      className="m3-label-medium chronos-accent-ink"
                      style={{ '--chronos-accent': hall.color } as React.CSSProperties}
                    >
                      • {hall.title[locale]}
                    </span>
                  ) : null}
                </div>
                <h2 className="m3-title-large m-0 mb-1">{item.title[locale]}</h2>
                <p className="m3-body-medium opacity-90 m-0 mb-2">{item.story[locale]}</p>
                <p className="m3-label-medium m-0 opacity-75">
                  {dict.exhibit.impactLabel}: {item.impact[locale]}
                </p>
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
