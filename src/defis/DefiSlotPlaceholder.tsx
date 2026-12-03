'use client';

import React from 'react';
import type { DefiPluginProps } from './types';
import { M3Button } from '@/components/m3/M3Button';

export function DefiSlotPlaceholder({
  locale,
  dir,
  slot,
  slug,
  accentColor,
  onReturnToMuseum,
}: DefiPluginProps & { slot: number; slug: string; accentColor: string }) {
  const copy = {
    fr: {
      badge: `Emplacement Ouvert • Portail #${slot}`,
      title: `Prêt pour votre Défi #${slot}`,
      desc: `Ce portail est automatiquement connecté à la Rotonde 3D et au menu Material 3. Remplacez simplement src/defis/${slug}/index.tsx (ou pointez manifest.ts vers un iframe dans public/defis/${slug}/) sans toucher au cœur du musée.`,
      back: 'Retourner au Musée 3D',
    },
    en: {
      badge: `Open Slot • Portal #${slot}`,
      title: `Ready for Challenge #${slot}`,
      desc: `This portal is automatically wired to the 3D Rotunda and Material 3 navigation. Simply replace src/defis/${slug}/index.tsx (or point manifest.ts to a static iframe in public/defis/${slug}/) without editing any core file.`,
      back: 'Return to 3D Museum',
    },
    ar: {
      badge: `مساحة مفتوحة • البوابة #${slot}`,
      title: `جاهز لتركيب التحدي #${slot}`,
      desc: `هذه البوابة مربوطة تلقائياً بالقاعة المركزية ثلاثية الأبعاد وبقائمة Material 3. يكفي استبدال الملف src/defis/${slug}/index.tsx (أو ربط iframe داخل public/defis/${slug}/) دون أي تعديل على نواة المتحف.`,
      back: 'العودة إلى المتحف 3D',
    },
  }[locale];

  return (
    <article
      dir={dir}
      className="m3-surface-card p-6 sm:p-8 max-w-3xl mx-auto"
      style={{ borderInlineStart: `6px solid ${accentColor}` }}
    >
      <span
        className="inline-flex items-center px-3 py-1 rounded-full m3-label-medium mb-4"
        style={{
          backgroundColor: 'var(--md-sys-color-surface-container-highest)',
          color: accentColor,
        }}
      >
        {copy.badge}
      </span>
      <h2 className="m3-headline-large mb-3">{copy.title}</h2>
      <p className="m3-body-large opacity-90 mb-6">{copy.desc}</p>

      <pre
        dir="ltr"
        className="p-4 rounded-2xl text-sm overflow-x-auto mb-6"
        style={{
          backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
          border: '1px solid var(--md-sys-color-outline-variant)',
        }}
      >
        <code>{`// src/defis/${slug}/manifest.ts\nrenderMode: 'embedded' | 'fullscreen' | 'iframe'`}</code>
      </pre>

      <M3Button variant="filled" icon="museum" onClick={onReturnToMuseum}>
        {copy.back}
      </M3Button>
    </article>
  );
}
