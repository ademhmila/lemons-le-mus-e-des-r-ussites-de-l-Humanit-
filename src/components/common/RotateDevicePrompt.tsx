'use client';

import React, { useEffect, useState } from 'react';
import type { Dictionary } from '@/i18n/types';
import { useMuseum } from '@/store/MuseumContext';
import { M3Icon } from '@/components/m3/M3Icon';
import { M3Button } from '@/components/m3/M3Button';

/**
 * Displays a crisp Material 3 overlay card whenever a mobile or tablet device opens the 3D scene
 * in portrait orientation, asking the user to rotate to landscape.
 * Automatically hides in 2D gallery mode or the instant the viewport switches to landscape.
 */
export function RotateDevicePrompt({ dict }: { dict: Dictionary }) {
  const { viewMode } = useMuseum();
  const [isPortraitDevice, setIsPortraitDevice] = useState(false);
  const [bypassed, setBypassed] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait) and (max-width: 1024px)');

    const syncOrientation = () => {
      const portrait = mq.matches || (window.innerWidth <= 1024 && window.innerHeight > window.innerWidth);
      setIsPortraitDevice(portrait);
      if (!portrait) {
        // Automatically clear portrait bypass when rotated to landscape
        setBypassed(false);
      }
    };

    syncOrientation();
    mq.addEventListener('change', syncOrientation);
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);

    return () => {
      mq.removeEventListener('change', syncOrientation);
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
    };
  }, []);

  if (viewMode === '2d' || !isPortraitDevice || bypassed) {
    return null;
  }

  return (
    <div
      id="rotate-device-prompt"
      role="region"
      aria-live="polite"
      aria-label={dict.rotatePrompt.title}
      className="m3-rotate-overlay"
    >
      <div className="m3-surface-card w-full max-w-sm p-6 sm:p-8 text-center flex flex-col items-center gap-4">
        <span
          className="px-3.5 py-1 rounded-full m3-label-medium"
          style={{
            backgroundColor: 'var(--md-sys-color-tertiary-container)',
            color: 'var(--md-sys-color-on-tertiary-container)',
          }}
        >
          {dict.rotatePrompt.badge}
        </span>

        {/* Animated Phone / Tablet Rotation Illustration */}
        <div
          className="m3-rotate-device-anim w-20 h-20 rounded-3xl flex items-center justify-center my-1"
          style={{
            backgroundColor: 'var(--md-sys-color-primary-container)',
            color: 'var(--md-sys-color-on-primary-container)',
            border: '2px solid var(--md-sys-color-primary)',
            boxShadow: '0 0 28px var(--chronos-glow-primary)',
          }}
          aria-hidden="true"
        >
          <M3Icon name="screen_rotation" size={40} />
        </div>

        <h2 className="m3-headline-medium m-0">{dict.rotatePrompt.title}</h2>
        <p className="m3-body-medium opacity-85 m-0">{dict.rotatePrompt.body}</p>

        <M3Button
          variant="tonal"
          icon="touch_app"
          onClick={() => setBypassed(true)}
          className="w-full mt-1"
        >
          {dict.rotatePrompt.continuePortrait}
        </M3Button>
      </div>
    </div>
  );
}
