import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary, isLocale } from '@/i18n';
import { EXHIBITS } from '@/data/exhibits';
import { LocaleSwitcher } from '@/components/common/LocaleSwitcher';

const OPEN_STACK = [
  { name: 'Next.js 16', license: 'MIT', url: 'https://nextjs.org/' },
  { name: 'React 19', license: 'MIT', url: 'https://react.dev/' },
  { name: 'Three.js', license: 'MIT', url: 'https://threejs.org/' },
  { name: 'Google Draco Decoder (gltf)', license: 'Apache 2.0', url: 'https://github.com/google/draco' },
  { name: 'Anime.js v4', license: 'MIT', url: 'https://animejs.com/' },
  { name: 'Tailwind CSS v4', license: 'MIT', url: 'https://tailwindcss.com/' },
  { name: 'Cloudflare Workers + DO', license: 'MIT App', url: 'https://workers.cloudflare.com/' },
  { name: 'Material Symbols & M3 Spec', license: 'Apache 2.0', url: 'https://m3.material.io/' },
  { name: 'Plus Jakarta Sans / Roboto / IBM Plex Sans Arabic', license: 'SIL OFL 1.1', url: 'https://fonts.google.com/' },
];

const OPEN_3D_MODELS = EXHIBITS.flatMap((ex) => (ex.modelCredit ? [{ id: ex.id, ...ex.modelCredit }] : []));

export default async function CreditsPage(props: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="m3-subpage-wrap max-w-4xl mx-auto px-4 sm:px-8 py-8 pb-16">
      <header className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <p className="m3-label-large mb-1" style={{ color: 'var(--md-sys-color-tertiary)' }}>
            {dict.brand.edition}
          </p>
          <h1 className="m3-display-medium m-0">{dict.credits.title}</h1>
          <p className="m3-body-large opacity-85 mt-2 mb-0">{dict.credits.subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <LocaleSwitcher currentLocale={locale} />
          <Link href={`/${locale}`} className="m3-btn m3-btn--filled m3-label-large no-underline">
            {dict.credits.backToMuseum}
          </Link>
        </div>
      </header>

      <div className="flex flex-col gap-5">
        <section className="m3-surface-card p-6">
          <h2 className="m3-title-large m-0 mb-2">{dict.credits.licenseTitle}</h2>
          <p className="m3-body-large opacity-90 m-0">{dict.credits.licenseBody}</p>
        </section>

        <section className="m3-surface-card p-6">
          <h2 className="m3-title-large m-0 mb-2">{dict.credits.assetsTitle}</h2>
          <p className="m3-body-large opacity-90 m-0">{dict.credits.assetsBody}</p>
        </section>

        <section className="m3-surface-card p-6">
          <h2 className="m3-title-large m-0 mb-1.5">{dict.credits.modelsTitle}</h2>
          <p className="m3-body-medium opacity-80 mt-0 mb-4">{dict.credits.modelsSubtitle}</p>
          <ul className="flex flex-col gap-3 m-0 p-0 list-none">
            {OPEN_3D_MODELS.map((m) => (
              <li
                key={m.id}
                className="p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container-low)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                }}
              >
                <div className="min-w-0">
                  <a
                    href={m.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="m3-title-medium no-underline block"
                    style={{ color: 'var(--md-sys-color-primary)' }}
                  >
                    {m.title}
                  </a>
                  <p className="m3-body-medium opacity-80 m-0">
                    {m.author} • {m.source}
                  </p>
                </div>
                <span
                  className="px-3 py-1 rounded-full m3-label-medium shrink-0"
                  style={{
                    backgroundColor: 'var(--md-sys-color-tertiary-container)',
                    color: 'var(--md-sys-color-on-tertiary-container)',
                  }}
                >
                  {m.license}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="m3-surface-card p-6">
          <h2 className="m3-title-large m-0 mb-4">{dict.credits.stackTitle}</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 m-0 p-0 list-none">
            {OPEN_STACK.map((lib) => (
              <li
                key={lib.name}
                className="p-3.5 rounded-2xl flex items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container-low)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                }}
              >
                <a
                  href={lib.url}
                  target="_blank"
                  rel="noreferrer"
                  className="m3-title-medium no-underline"
                  style={{ color: 'var(--md-sys-color-primary)' }}
                >
                  {lib.name}
                </a>
                <span
                  className="px-2.5 py-0.5 rounded-full m3-label-medium"
                  style={{
                    backgroundColor: 'var(--md-sys-color-secondary-container)',
                    color: 'var(--md-sys-color-on-secondary-container)',
                  }}
                >
                  {lib.license}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
