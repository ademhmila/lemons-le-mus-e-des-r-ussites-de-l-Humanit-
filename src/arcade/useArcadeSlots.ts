'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ARCADE_UPDATED_EVENT,
  cloneDefaultSlots,
  fetchArcadeSlots,
} from './registry';
import type { ArcadeSlotConfig } from './types';

export function useArcadeSlots() {
  const [slots, setSlots] = useState<ArcadeSlotConfig[]>(() => cloneDefaultSlots());
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const next = await fetchArcadeSlots();
    setSlots(next);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
    const onUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<ArcadeSlotConfig[]>).detail;
      if (Array.isArray(detail)) {
        setSlots(detail);
      }
    };
    window.addEventListener(ARCADE_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(ARCADE_UPDATED_EVENT, onUpdate);
  }, [refresh]);

  return { slots, setSlots, loading, refresh };
}
