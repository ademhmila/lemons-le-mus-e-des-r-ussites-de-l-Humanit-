'use client';

import React from 'react';
import type { Dictionary } from '@/i18n/types';
import type { InteractableTarget } from '@/engine/types';
import { M3Button } from '@/components/m3/M3Button';

export function DesktopHintsHUD({
  dict,
  nearestTarget,
  showControls,
  onInteract,
}: {
  dict: Dictionary;
  nearestTarget: InteractableTarget | null;
  showControls: boolean;
  onInteract: () => void;
}) {
  if (!nearestTarget && !showControls) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 inset-x-0 z-20 hidden lg:flex flex-col items-center gap-2 px-4">
      {nearestTarget ? (
        <div className="pointer-events-auto">
          <M3Button
            variant="tertiary"
            icon="eye"
            onClick={onInteract}
            className="!min-h-[42px] !px-4 m3-ambient-pulse"
          >
            [E] {nearestTarget.label}
          </M3Button>
        </div>
      ) : null}

      {showControls ? (
        <div className="pointer-events-auto m3-surface-glass rounded-full px-4 py-1.5 flex items-center gap-3 m3-label-medium opacity-85">
          <span>{dict.controls.moveHint}</span>
          <span aria-hidden="true" className="opacity-35">•</span>
          <span>{dict.controls.lookHint}</span>
          <span aria-hidden="true" className="opacity-35">•</span>
          <span>{dict.controls.jumpHint}</span>
          <span aria-hidden="true" className="opacity-35">•</span>
          <span>{dict.controls.interactHint}</span>
        </div>
      ) : null}
    </div>
  );
}
