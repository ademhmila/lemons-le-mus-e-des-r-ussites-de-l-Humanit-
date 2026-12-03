'use client';

import React, { useEffect, useRef } from 'react';
import { createScope, createTimeline, stagger } from 'animejs';
import type { Dictionary } from '@/i18n/types';
import { M3Button } from '@/components/m3/M3Button';

export function IntroTimeJump({
  dict,
  motionPaused,
  onEnter,
}: {
  dict: Dictionary;
  motionPaused: boolean;
  onEnter: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || motionPaused) return;

    const scope = createScope({
      root,
      mediaQueries: {
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
    }).add((self) => {
      const reduced = Boolean(self?.matches.reduceMotion);
      if (reduced) return;

      createTimeline({ defaults: { ease: 'out(3)' } })
        .add('.intro-stagger', {
          opacity: [0, 1],
          translateY: [24, 0],
          duration: 550,
          delay: stagger(90),
        })
        .add(
          '.intro-year-chip',
          {
            scale: [0.85, 1.06, 1],
            duration: 700,
          },
          '-=200',
        );
    });

    return () => scope.revert();
  }, [motionPaused]);

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 overflow-y-auto"
      style={{
        background:
          'radial-gradient(circle at 50% 20%, color-mix(in srgb, var(--md-sys-color-primary-container) 55%, var(--md-sys-color-surface)) 0%, var(--md-sys-color-surface) 75%)',
      }}
    >
      <div className="m3-surface-glass rounded-[28px] p-6 sm:p-10 max-w-2xl w-full flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className="intro-stagger inline-flex items-center px-3.5 py-1.5 rounded-full m3-label-medium"
            style={{
              backgroundColor: 'var(--md-sys-color-tertiary-container)',
              color: 'var(--md-sys-color-on-tertiary-container)',
            }}
          >
            {dict.intro.badge}
          </span>

          <M3Button variant="text" onClick={onEnter}>
            {dict.intro.skipButton}
          </M3Button>
        </div>

        <div
          className="intro-stagger p-4 rounded-2xl"
          style={{
            backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
            border: '1px solid var(--md-sys-color-outline-variant)',
          }}
        >
          <p className="m3-label-medium opacity-75 mb-1">{dict.intro.promptLabel}</p>
          <p className="m3-title-medium m-0" style={{ color: 'var(--md-sys-color-primary)' }}>
            {dict.intro.promptText}
          </p>
        </div>

        <div className="intro-stagger flex items-center justify-center gap-4 py-1">
          <span
            className="intro-year-chip px-4 py-1.5 rounded-xl m3-title-large"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-highest)',
            }}
          >
            {dict.intro.returnYear}
          </span>
          <span aria-hidden="true" className="m3-title-large opacity-70">
            ⇄
          </span>
          <span
            className="intro-year-chip px-4 py-1.5 rounded-xl m3-title-large"
            style={{
              backgroundColor: 'var(--md-sys-color-primary-container)',
              color: 'var(--md-sys-color-on-primary-container)',
            }}
          >
            {dict.intro.futureYear}
          </span>
        </div>

        <h1 className="intro-stagger m3-display-medium m-0">{dict.intro.missionTitle}</h1>
        <p className="intro-stagger m3-body-large opacity-90 m-0">{dict.intro.missionBody}</p>

        <div className="intro-stagger flex flex-wrap items-center gap-3 pt-2">
          <M3Button variant="filled" icon="museum" onClick={onEnter}>
            {dict.intro.enterButton}
          </M3Button>
        </div>
      </div>
    </div>
  );
}
