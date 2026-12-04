'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useArcadeSlots } from '@/arcade/useArcadeSlots';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { ArcadeCabinetScreen } from './ArcadeCabinetScreen';

export function ArcadeStandaloneHost({
  slug,
  locale,
  dict,
}: {
  slug: string;
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const { slots, setSlots } = useArcadeSlots();
  const activeSlot = slots.find((s) => s.slug === slug) ?? slots[0];

  return (
    <div className="h-dvh w-full flex flex-col overflow-hidden">
      <ArcadeCabinetScreen
        slots={slots}
        activeSlot={activeSlot}
        locale={locale}
        dict={dict}
        onSelectSlot={(nextSlug) => router.push(`/${locale}/defis/${nextSlug}`)}
        onSlotsUpdated={setSlots}
        onExit={() => router.push(`/${locale}`)}
        exitLabel={dict.defis.backToMuseum}
      />
    </div>
  );
}
