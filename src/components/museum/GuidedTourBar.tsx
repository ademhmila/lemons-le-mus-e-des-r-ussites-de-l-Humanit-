'use client';

import React, { useEffect, useState } from 'react';
import type { ExhibitItem } from '@/data/types';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { M3Button } from '@/components/m3/M3Button';

export function GuidedTourBar({
  exhibits,
  tourIndex,
  locale,
  dict,
  onPrev,
  onNext,
  onInspectCurrent,
  onClose,
}: {
  exhibits: ExhibitItem[];
  tourIndex: number;
  locale: Locale;
  dict: Dictionary;
  onPrev: () => void;
  onNext: () => void;
  onInspectCurrent: () => void;
  onClose: () => void;
}) {
  const [autoPlay, setAutoPlay] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const current = exhibits[tourIndex];

  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      onNext();
    }, 6500);
    return () => window.clearInterval(timer);
  }, [autoPlay, onNext]);

  useEffect(() => {
    if (!voiceEnabled || !current || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      `${current.title[locale]}. ${current.tagline[locale]}`,
    );
    utter.lang = locale === 'ar' ? 'ar-SA' : locale === 'en' ? 'en-US' : 'fr-FR';
    window.speechSynthesis.speak(utter);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [voiceEnabled, current, locale]);

  if (!current) return null;

  return (
    <aside
      aria-label={dict.tour.guideName}
      className="fixed top-20 inset-x-3 sm:inset-x-auto sm:start-[102px] sm:max-w-md z-30 m3-surface-glass rounded-3xl p-4 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="m3-label-medium" style={{ color: 'var(--md-sys-color-tertiary)' }}>
          {dict.tour.guideName} • {dict.tour.stepOf} {tourIndex + 1}/{exhibits.length}
        </span>
        <div className="flex items-center gap-1">
          <M3Button
            variant="icon"
            icon={voiceEnabled ? 'volume' : 'volume_off'}
            aria-label={voiceEnabled ? dict.tour.voiceOn : dict.tour.voiceOff}
            aria-pressed={voiceEnabled}
            onClick={() => setVoiceEnabled((v) => !v)}
          />
          <M3Button
            variant="icon"
            icon="close"
            aria-label={dict.tour.close}
            onClick={onClose}
          />
        </div>
      </div>

      <div>
        <h2 className="m3-title-medium m-0">
          {current.year} — {current.title[locale]}
        </h2>
        <p className="m3-body-medium opacity-85 m-0 mt-1">{current.tagline[locale]}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <M3Button
            variant="outlined"
            icon="prev"
            aria-label={dict.tour.prev}
            onClick={onPrev}
            className="!px-3 !min-h-[40px]"
          />
          <M3Button
            variant="tonal"
            icon={autoPlay ? 'pause' : 'play'}
            aria-label={autoPlay ? dict.tour.pause : dict.tour.play}
            onClick={() => setAutoPlay((p) => !p)}
            className="!px-3.5 !min-h-[40px]"
          >
            {autoPlay ? dict.tour.pause : dict.tour.play}
          </M3Button>
          <M3Button
            variant="outlined"
            icon="next"
            aria-label={dict.tour.next}
            onClick={onNext}
            className="!px-3 !min-h-[40px]"
          />
        </div>

        <M3Button
          variant="filled"
          icon="eye"
          onClick={onInspectCurrent}
          className="!px-3.5 !min-h-[40px]"
        >
          {dict.hud.inspectExhibit}
        </M3Button>
      </div>
    </aside>
  );
}
