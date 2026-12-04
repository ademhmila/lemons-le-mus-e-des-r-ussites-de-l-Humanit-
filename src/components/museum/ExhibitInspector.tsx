'use client';

import React, { useEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import type { ExhibitItem } from '@/data/types';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useMuseum } from '@/store/MuseumContext';
import { M3SideSheet } from '@/components/m3/M3SideSheet';
import { M3Button } from '@/components/m3/M3Button';
import { getHallById } from '@/data/halls';

export function ExhibitInspector({
  exhibit,
  locale,
  dict,
  onClose,
  onRestored,
  onTeleport,
}: {
  exhibit: ExhibitItem | null;
  locale: Locale;
  dict: Dictionary;
  onClose: () => void;
  onRestored?: (id: string) => void;
  onTeleport?: (exhibit: ExhibitItem) => void;
}) {
  const { restoredIds, restoreMemory, motionPaused, announce } = useMuseum();
  const [feedback, setFeedback] = useState<'none' | 'wrong' | 'ok'>('none');
  const badgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setFeedback('none');
  }, [exhibit?.id]);

  if (!exhibit) {
    return (
      <M3SideSheet open={false} onClose={onClose} title="" closeLabel={dict.exhibit.close}>
        <div />
      </M3SideSheet>
    );
  }

  const hall = getHallById(exhibit.hallId);
  const isFuture = exhibit.era === 'future';
  const isRestored = !isFuture || restoredIds.includes(exhibit.id);

  const eraLabel =
    exhibit.era === 'ephemeral'
      ? dict.exhibit.ephemeralBadge
      : isFuture
        ? isRestored
          ? dict.exhibit.restoredBadge
          : dict.exhibit.futureBadge
        : dict.exhibit.archiveBadge;

  const handleChoice = (idx: number) => {
    if (!exhibit.restoration) return;
    if (idx === exhibit.restoration.correctIndex) {
      restoreMemory(exhibit.id);
      setFeedback('ok');
      onRestored?.(exhibit.id);
      announce(dict.exhibit.restoreSuccess);
      if (!motionPaused && badgeRef.current) {
        animate(badgeRef.current, {
          scale: [
            { to: 1.08, duration: 220, ease: 'out(3)' },
            { to: 1, duration: 360, ease: 'out(4)' },
          ],
        });
      }
    } else {
      setFeedback('wrong');
      announce(dict.exhibit.restoreWrong);
    }
  };

  return (
    <M3SideSheet
      open={Boolean(exhibit)}
      onClose={onClose}
      title={exhibit.title[locale]}
      closeLabel={dict.exhibit.close}
    >
      <div className="flex flex-col gap-4">
        <div ref={badgeRef} className="flex flex-wrap items-center gap-2">
          <span
            className="px-3 py-1 rounded-full m3-label-medium"
            style={{
              backgroundColor: 'var(--md-sys-color-primary-container)',
              color: 'var(--md-sys-color-on-primary-container)',
            }}
          >
            {exhibit.year}
          </span>
          <span
            className="px-3 py-1 rounded-full m3-label-medium"
            style={{
              backgroundColor: isRestored
                ? 'var(--md-sys-color-secondary-container)'
                : 'var(--md-sys-color-tertiary-container)',
              color: isRestored
                ? 'var(--md-sys-color-on-secondary-container)'
                : 'var(--md-sys-color-on-tertiary-container)',
            }}
          >
            {eraLabel}
          </span>
          {hall ? (
            <span
              className="px-3 py-1 rounded-full m3-label-medium"
              style={{
                border: `1px solid ${hall.color}`,
                color: 'var(--md-sys-color-on-surface)',
              }}
            >
              {hall.title[locale]}
            </span>
          ) : null}
        </div>

        <p
          className="m3-title-medium m-0 chronos-accent-ink"
          style={{ '--chronos-accent': exhibit.accentColor } as React.CSSProperties}
        >
          {exhibit.tagline[locale]}
        </p>

        {exhibit.author ? (
          <p className="m3-label-medium opacity-75 m-0">
            {dict.exhibit.byAuthor}: {exhibit.author}
          </p>
        ) : null}

        <p className="m3-body-large m-0 opacity-90">{exhibit.story[locale]}</p>

        <div
          className="p-4 rounded-2xl"
          style={{
            backgroundColor: 'var(--md-sys-color-surface-container-low)',
            borderInlineStart: `4px solid ${exhibit.accentColor}`,
          }}
        >
          <p className="m3-label-medium opacity-75 mb-1">{dict.exhibit.impactLabel}</p>
          <p className="m3-body-medium m-0">{exhibit.impact[locale]}</p>
        </div>

        {isFuture && exhibit.restoration ? (
          <div
            className="p-4 rounded-2xl flex flex-col gap-3"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-highest)',
              border: '1px solid var(--md-sys-color-outline-variant)',
            }}
          >
            <h2 className="m3-title-medium m-0">{dict.exhibit.restoreHeading}</h2>

            {!isRestored ? (
              <>
                <p className="m3-body-medium opacity-80 m-0">{dict.exhibit.fadingWarning}</p>
                <p className="m3-body-large m-0 font-semibold">
                  {exhibit.restoration.question[locale]}
                </p>
                <div className="flex flex-col gap-2">
                  {exhibit.restoration.choices.map((choice, idx) => (
                    <M3Button
                      key={idx}
                      variant="outlined"
                      onClick={() => handleChoice(idx)}
                      className="!justify-start !text-start !rounded-2xl !py-2.5 !px-4"
                    >
                      {choice[locale]}
                    </M3Button>
                  ))}
                </div>
                {feedback === 'wrong' ? (
                  <p role="alert" className="m3-body-medium m-0" style={{ color: 'var(--md-sys-color-error)' }}>
                    {dict.exhibit.restoreWrong}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="m3-body-medium m-0" style={{ color: 'var(--md-sys-color-secondary)' }}>
                {feedback === 'ok' ? dict.exhibit.restoreSuccess : ''}{' '}
                {exhibit.restoration.restoredInsight[locale]}
              </p>
            )}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          {onTeleport ? (
            <M3Button variant="tonal" icon="center_focus" onClick={() => onTeleport(exhibit)}>
              {dict.exhibit.teleportHere}
            </M3Button>
          ) : (
            <span />
          )}
          <M3Button variant="filled" onClick={onClose}>
            {dict.exhibit.close}
          </M3Button>
        </div>
      </div>
    </M3SideSheet>
  );
}
