'use client';

import React from 'react';
import type { DefiPluginProps } from '../types';
import { M3Button } from '@/components/m3/M3Button';

export default function TemplateDefi({
  locale,
  dir,
  onReturnToMuseum,
}: DefiPluginProps) {
  return (
    <section dir={dir} className="m3-surface-card p-6 max-w-3xl mx-auto my-6">
      <h2 className="m3-headline-medium mb-2">
        {locale === 'ar'
          ? 'قالب التحدي المفتوح'
          : locale === 'en'
            ? 'Open Challenge Blueprint'
            : 'Modèle de Défi Ouvert'}
      </h2>
      <p className="m3-body-large mb-6 opacity-85">
        {locale === 'ar'
          ? 'استبدل هذا المكوّن بتطبيق التحدي الخاص بك بدون تعديل أي ملف في نواة المتحف.'
          : locale === 'en'
            ? 'Replace this component with your challenge experience without editing any core museum file.'
            : 'Remplacez ce composant par votre défi sans modifier aucun fichier du cœur du musée.'}
      </p>
      <M3Button variant="filled" icon="museum" onClick={onReturnToMuseum}>
        {locale === 'ar' ? 'العودة إلى المتحف' : locale === 'en' ? 'Return to Museum' : 'Retour au Musée'}
      </M3Button>
    </section>
  );
}
