'use client';

import React, { useEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import { getDictionary } from '@/i18n';
import type { DefiPluginProps } from './types';
import { M3Button } from '@/components/m3/M3Button';
import { M3Icon } from '@/components/m3/M3Icon';

export function DefiSlotPlaceholder({
  locale,
  dir,
  reducedMotion,
  slot,
  slug,
  accentColor,
  onReturnToMuseum,
  multiplayer,
}: DefiPluginProps & { slot: number; slug: string; accentColor: string }) {
  const dict = getDictionary(locale);
  const [playing, setPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const [score, setScore] = useState(0);
  const [activeNode, setActiveNode] = useState(0);
  const nodeGridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing) return;
    if (timeLeft <= 0) {
      setPlaying(false);
      multiplayer?.submitScore(score);
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [playing, timeLeft, score, multiplayer]);

  const handleHitNode = (idx: number) => {
    if (!playing) return;
    if (idx === activeNode) {
      const nextScore = score + 120;
      setScore(nextScore);
      setActiveNode((idx + 1 + Math.floor(Math.random() * 3)) % 4);
      multiplayer?.submitScore(nextScore);

      if (!reducedMotion && nodeGridRef.current) {
        animate(nodeGridRef.current.children[idx], {
          scale: [0.9, 1.12, 1],
          duration: 240,
          ease: 'out(3)',
        });
      }
    }
  };

  const devCopy = {
    fr: {
      desc: `Ce portail est automatiquement connecté à la Rotonde 3D, au mode Co-Op et au menu Material 3. Remplacez src/defis/${slug}/index.tsx (ou pointez manifest.ts vers public/defis/${slug}/index.html) sans toucher au cœur du musée.`,
      back: 'Retourner au Musée 3D',
    },
    en: {
      desc: `This portal is automatically wired to the 3D Rotunda, Co-Op Squad bridge, and Material 3 navigation. Replace src/defis/${slug}/index.tsx (or set manifest.ts iframeSrc to /defis/${slug}/index.html) with zero core edits.`,
      back: 'Return to 3D Museum',
    },
    ar: {
      desc: `هذه البوابة مربوطة تلقائياً بالقاعة المركزية 3D واللعب الجماعي وقائمة Material 3. استبدل src/defis/${slug}/index.tsx (أو اربط iframe في public/defis/${slug}/index.html) دون تعديل نواة المتحف.`,
      back: 'العودة إلى المتحف 3D',
    },
  }[locale];

  const scores = multiplayer?.scores ?? [];
  const teamTotal = scores.reduce((sum, s) => sum + s.score, 0);

  return (
    <div dir={dir} className="flex flex-col gap-5 max-w-4xl mx-auto">
      {/* Main Hero: Playable Solo & Co-Op Arena */}
      <article
        className="m3-surface-card p-6 sm:p-8 flex flex-col gap-5"
        style={{ borderTop: `5px solid ${accentColor}` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full m3-label-large"
            style={{
              backgroundColor: 'var(--md-sys-color-secondary-container)',
              color: 'var(--md-sys-color-on-secondary-container)',
            }}
          >
            <M3Icon name="sports_esports" size={18} />
            <span>Portail #{slot} • Co-Op Ready</span>
          </span>

          <span
            className="px-4 py-1 rounded-full m3-title-medium"
            style={{
              backgroundColor: 'var(--md-sys-color-tertiary-container)',
              color: 'var(--md-sys-color-on-tertiary-container)',
            }}
          >
            ⏱ {playing ? `${timeLeft}s` : '15s'}
          </span>
        </div>

        <div>
          <h2 className="m3-headline-medium m-0 mb-1.5">{dict.squad.syncGameTitle}</h2>
          <p className="m3-body-large opacity-85 m-0">{dict.squad.syncGameSubtitle}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div
            className="p-3.5 rounded-2xl flex items-center justify-between"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-low)',
              border: '1px solid var(--md-sys-color-outline-variant)',
            }}
          >
            <span className="m3-label-large opacity-85">{dict.squad.syncScoreLabel}</span>
            <strong className="m3-title-large" style={{ color: 'var(--md-sys-color-primary)' }}>
              {score}
            </strong>
          </div>
          <div
            className="p-3.5 rounded-2xl flex items-center justify-between"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-low)',
              border: '1px solid var(--md-sys-color-outline-variant)',
            }}
          >
            <span className="m3-label-large opacity-85">{dict.squad.teamTotalLabel}</span>
            <strong className="m3-title-large" style={{ color: 'var(--md-sys-color-secondary)' }}>
              {teamTotal}
            </strong>
          </div>
        </div>

        <div ref={nodeGridRef} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((idx) => {
            const isHot = playing && activeNode === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={!playing}
                onClick={() => handleHitNode(idx)}
                className="min-h-[82px] rounded-2xl border-2 font-bold cursor-pointer transition-all flex flex-col items-center justify-center gap-1.5"
                style={{
                  backgroundColor: isHot
                    ? accentColor
                    : 'var(--md-sys-color-surface-container-lowest)',
                  color: isHot ? '#050814' : 'var(--md-sys-color-on-surface)',
                  borderColor: isHot ? '#ffffff' : 'var(--md-sys-color-outline-variant)',
                  opacity: playing ? 1 : 0.65,
                  transform: isHot ? 'scale(1.03)' : 'scale(1)',
                }}
              >
                <M3Icon name="sparkle" size={22} />
                <span className="m3-label-large">{isHot ? dict.squad.syncHitBtn : `Q-${idx + 1}`}</span>
              </button>
            );
          })}
        </div>

        {scores.length > 0 ? (
          <div
            className="p-4 rounded-2xl"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
              border: '1px solid var(--md-sys-color-outline-variant)',
            }}
          >
            <p className="m3-label-large m-0 mb-2.5">{dict.squad.leaderboardTitle}</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 m-0 p-0 list-none">
              {scores.map((s) => (
                <li
                  key={s.playerId}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl"
                  style={{ backgroundColor: 'var(--md-sys-color-surface-container)' }}
                >
                  <span className="flex items-center gap-2 m3-label-large">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.name}
                  </span>
                  <strong className="m3-title-medium" style={{ color: 'var(--md-sys-color-tertiary)' }}>
                    {s.score}
                  </strong>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <M3Button
            variant="filled"
            icon="play"
            onClick={() => {
              setScore(0);
              setTimeLeft(15);
              setActiveNode(Math.floor(Math.random() * 4));
              setPlaying(true);
            }}
            className="flex-1 sm:flex-initial"
          >
            {dict.squad.syncStartBtn}
          </M3Button>
          <M3Button variant="outlined" icon="museum" onClick={onReturnToMuseum}>
            {devCopy.back}
          </M3Button>
        </div>
      </article>

      {/* Clean Native <details> Developer Disclosure (No noise for normal visitors) */}
      <details className="m3-details">
        <summary className="m3-label-large">{dict.squad.devGuideSummary}</summary>
        <div className="mt-3 flex flex-col gap-3">
          <p className="m3-body-medium opacity-85 m-0">{devCopy.desc}</p>
          <pre
            dir="ltr"
            className="p-3.5 rounded-2xl text-xs overflow-x-auto m-0"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
              border: '1px solid var(--md-sys-color-outline-variant)',
            }}
          >
            <code>{`// src/defis/${slug}/manifest.ts\nrenderMode: 'embedded' | 'fullscreen' | 'iframe'\n// props.multiplayer -> live Co-Op Squad`}</code>
          </pre>
        </div>
      </details>
    </div>
  );
}
