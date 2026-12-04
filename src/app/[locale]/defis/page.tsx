import React from 'react';
import { notFound } from 'next/navigation';
import { getDictionary, isLocale } from '@/i18n';
import { ArcadeHubClient } from '@/components/arcade/ArcadeHubClient';

export default async function DefisHubPage(props: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return <ArcadeHubClient locale={locale} dict={dict} />;
}
