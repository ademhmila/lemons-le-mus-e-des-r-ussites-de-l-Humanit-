'use client';

import React from 'react';
import type { Dictionary } from '@/i18n/types';
import type { InteractableTarget } from '@/engine/types';
import { M3Button } from '@/components/m3/M3Button';

export function DesktopHintsHUD({
  dict,
  nearestTarget,
  onInteract,
}: {
  dict: Dictionary;
  nearestTarget: InteractableTarget | null;
  onInteract: () => void;
}) {
  return (
    <div className="pointer-events-none fixed bottom-4 inset-x-0 sm:ps-[86px] z-20 hidden lg:flex flex-col items-center gap-1.5 px-4">
      <div className="pointer-events-auto m3-surface-glass rounded-full px-4 py-2 flex items-center gap-4">
        <span className="m3-label-medium opacity-85">{dict.controls.moveHint}</span>
        <span aria-hidden="true" className="opacity-35">•</span>
        <span className="m3-label-medium opacity-85">{dict.controls.lookHint}</span>
        <span aria-hidden="true" className="opacity-35">•</span>
        <span className="m3-label-medium opacity-85">{dict.controls.tourHint}</span>
        <span aria-hidden="true" className="opacity-35">•</span>
        <span className="m3-label-medium opacity-85">{dict.controls.mapHint}</span>
        <span aria-hidden="true" className="opacity-35">•</span>
        <span className="m3-label-medium opacity-85">{dict.controls.jumpHint}</span>

        {nearestTarget ? (
          <M3Button
            variant="tertiary"
            icon="eye"
            onClick={onInteract}
            className="!min-h-[36px] !py-1 !px-3.5 m3-ambient-pulse"
          >
            [E] {nearestTarget.label}
          </M3Button>
        ) : (
          <span className="m3-label-medium opacity-70">{dict.controls.interactHint}</span>
        )}
      </div>
      <p className="m3-label-medium opacity-65 m-0 px-3 py-0.5 rounded-full m3-surface-glass">
        {dict.hud.tapFloorHint}
      </p>
    </div>
  );
}
