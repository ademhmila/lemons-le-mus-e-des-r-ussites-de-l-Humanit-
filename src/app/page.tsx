'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function HomeRedirectPage() {
  useEffect(() => {
    window.location.replace('/fr');
  }, []);

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center p-6 text-center gap-4">
      <h1 className="m3-display-medium m-0">CHRONOS 2046</h1>
      <p className="m3-body-large opacity-80 m-0">
        Le Musée des Réussites de l’Humanité — La Nuit de l’Info 2026
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link href="/fr" className="m3-btn m3-btn--filled m3-label-large no-underline">
          Français
        </Link>
        <Link href="/en" className="m3-btn m3-btn--tonal m3-label-large no-underline">
          English
        </Link>
        <Link href="/ar" className="m3-btn m3-btn--outlined m3-label-large no-underline">
          العربية
        </Link>
      </div>
    </main>
  );
}
