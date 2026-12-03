import React from 'react';
import { notFound } from 'next/navigation';
import { getDictionary, isLocale } from '@/i18n';
import { MuseumExperience } from '@/components/museum/MuseumExperience';

export default async function LocaleMuseumPage(props: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  if (!isLocale(locale)) notFound();

  const dict = getDictionary(locale);
  return <MuseumExperience locale={locale} dict={dict} />;
}
