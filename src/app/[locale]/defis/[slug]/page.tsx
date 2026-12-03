import React from 'react';
import { notFound } from 'next/navigation';
import { getDictionary, isLocale, LOCALES } from '@/i18n';
import { DEFI_PLUGINS, getDefiBySlug } from '@/defis/registry.generated';
import { DefiHost } from '@/defis/DefiHost';

export function generateStaticParams() {
  return LOCALES.flatMap((locale) =>
    DEFI_PLUGINS.map((plugin) => ({
      locale,
      slug: plugin.slug,
    })),
  );
}

export default async function DefiDetailPage(props: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await props.params;
  if (!isLocale(locale)) notFound();

  const plugin = getDefiBySlug(slug);
  if (!plugin) notFound();

  const dict = getDictionary(locale);
  return <DefiHost slug={slug} locale={locale} dict={dict} />;
}
