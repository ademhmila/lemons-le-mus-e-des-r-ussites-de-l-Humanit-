'use client';

import React from 'react';
import { useMuseum } from '@/store/MuseumContext';

export function LiveAnnouncer() {
  const { announcement } = useMuseum();

  return (
    <div aria-live="polite" aria-atomic="true" className="visually-hidden">
      {announcement}
    </div>
  );
}
