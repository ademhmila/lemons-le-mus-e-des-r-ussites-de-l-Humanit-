import React from 'react';
import { notFound } from 'next/navigation';
import { getDictionary, isLocale, LOCALES } from '@/i18n';
import { ARCADE_DEFAULT_SLOTS, getDefaultSlotBySlug } from '@/arcade/registry';
import { ArcadeStandaloneHost } from '@/components/arcade/ArcadeStandaloneHost';

export function generateStaticParams() {
  return LOCALES.flatMap((locale) =>
    ARCADE_DEFAULT_SLOTS.map((slot) => ({
      locale,
      slug: slot.slug,
    })),
  );
}

export default async function DefiDetailPage(props: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await props.params;
  if (!isLocale(locale)) notFound();

  const slotCfg = getDefaultSlotBySlug(slug);
  if (!slotCfg) notFound();

  const dict = getDictionary(locale);
  return <ArcadeStandaloneHost slug={slug} locale={locale} dict={dict} />;
}
