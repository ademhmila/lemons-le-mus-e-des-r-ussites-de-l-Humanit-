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

  const copy = {
    fr: {
      badge: `Emplacement Ouvert • Portail #${slot}`,
      title: `Prêt pour votre Défi #${slot}`,
      desc: `Ce portail est automatiquement connecté à la Rotonde 3D, à l’Escouade Co-Op et au menu Material 3. Remplacez simplement src/defis/${slug}/index.tsx (ou pointez manifest.ts vers un iframe dans public/defis/${slug}/) sans toucher au cœur du musée.`,
      back: 'Retourner au Musée 3D',
    },
    en: {
      badge: `Open Slot • Portal #${slot}`,
      title: `Ready for Challenge #${slot}`,
      desc: `This portal is automatically wired to the 3D Rotunda, Co-Op Squad bridge, and Material 3 navigation. Simply replace src/defis/${slug}/index.tsx (or point manifest.ts to a static iframe in public/defis/${slug}/) without editing any core file.`,
      back: 'Return to 3D Museum',
    },
    ar: {
      badge: `مساحة مفتوحة • البوابة #${slot}`,
      title: `جاهز لتركيب التحدي #${slot}`,
      desc: `هذه البوابة مربوطة تلقائياً بالقاعة المركزية ثلاثية الأبعاد، وفريق اللعب الجماعي، وقائمة Material 3. يكفي استبدال الملف src/defis/${slug}/index.tsx (أو ربط iframe داخل public/defis/${slug}/) دون أي تعديل على نواة المتحف.`,
      back: 'العودة إلى المتحف 3D',
    },
  }[locale];

  const scores = multiplayer?.scores ?? [];
  const teamTotal = scores.reduce((sum, s) => sum + s.score, 0);

  return (
    <div dir={dir} className="grid grid-cols-1 lg:grid-cols-2 gap-5 max-w-5xl mx-auto">
      {/* Developer Open-Slot Card */}
      <article
        className="m3-surface-card p-6 sm:p-7 flex flex-col justify-between gap-5"
        style={{ borderInlineStart: `6px solid ${accentColor}` }}
      >
        <div>
          <span
            className="inline-flex items-center px-3 py-1 rounded-full m3-label-medium mb-4"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-highest)',
              color: accentColor,
            }}
          >
            {copy.badge}
          </span>
          <h2 className="m3-headline-medium mb-3">{copy.title}</h2>
          <p className="m3-body-medium opacity-90 mb-5">{copy.desc}</p>

          <pre
            dir="ltr"
            className="p-4 rounded-2xl text-xs overflow-x-auto m-0"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
              border: '1px solid var(--md-sys-color-outline-variant)',
            }}
          >
            <code>{`// src/defis/${slug}/manifest.ts\nrenderMode: 'embedded' | 'fullscreen' | 'iframe'\n// props.multiplayer -> live Co-Op Squad`}</code>
          </pre>
        </div>

        <M3Button variant="outlined" icon="museum" onClick={onReturnToMuseum}>
          {copy.back}
        </M3Button>
      </article>

      {/* Live Playable Solo / Co-Op Quantum Sync Mini-Game */}
      <article className="m3-surface-card p-6 sm:p-7 flex flex-col justify-between gap-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 m3-label-large" style={{ color: 'var(--md-sys-color-secondary)' }}>
              <M3Icon name="sports_esports" size={20} />
              Co-Op Ready
            </span>
            <span className="m3-title-medium" style={{ color: 'var(--md-sys-color-tertiary)' }}>
              {playing ? `${timeLeft}s` : '15s'}
            </span>
          </div>
          <h2 className="m3-headline-medium m-0 mb-2">{dict.squad.syncGameTitle}</h2>
          <p className="m3-body-medium opacity-85 m-0 mb-4">{dict.squad.syncGameSubtitle}</p>

          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <span className="m3-label-large">
              {dict.squad.syncScoreLabel}: <strong style={{ color: 'var(--md-sys-color-primary)' }}>{score}</strong>
            </span>
            <span className="m3-label-large">
              {dict.squad.teamTotalLabel}: <strong style={{ color: 'var(--md-sys-color-secondary)' }}>{teamTotal}</strong>
            </span>
          </div>

          <div ref={nodeGridRef} className="grid grid-cols-2 gap-3 mb-4">
            {[0, 1, 2, 3].map((idx) => {
              const isHot = playing && activeNode === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!playing}
                  onClick={() => handleHitNode(idx)}
                  className="min-h-[68px] rounded-2xl border-2 font-bold cursor-pointer transition-colors flex items-center justify-center gap-2"
                  style={{
                    backgroundColor: isHot
                      ? accentColor
                      : 'var(--md-sys-color-surface-container-lowest)',
                    color: isHot ? '#050814' : 'var(--md-sys-color-on-surface)',
                    borderColor: isHot ? '#ffffff' : 'var(--md-sys-color-outline-variant)',
                    opacity: playing ? 1 : 0.65,
                  }}
                >
                  <M3Icon name="sparkle" size={20} />
                  <span>{isHot ? dict.squad.syncHitBtn : `Q-${idx + 1}`}</span>
                </button>
              );
            })}
          </div>

          {/* Live Squad Leaderboard */}
          {scores.length > 0 ? (
            <div
              className="p-3 rounded-2xl"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                border: '1px solid var(--md-sys-color-outline-variant)',
              }}
            >
              <p className="m3-label-medium opacity-75 m-0 mb-2">{dict.squad.leaderboardTitle}</p>
              <ul className="flex flex-col gap-1.5 m-0 p-0 list-none">
                {scores.map((s) => (
                  <li key={s.playerId} className="flex items-center justify-between gap-2 m3-label-large">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                      {s.name}
                    </span>
                    <span style={{ color: 'var(--md-sys-color-tertiary)' }}>{s.score}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <M3Button
          variant="filled"
          icon="play"
          onClick={() => {
            setScore(0);
            setTimeLeft(15);
            setActiveNode(Math.floor(Math.random() * 4));
            setPlaying(true);
          }}
        >
          {dict.squad.syncStartBtn}
        </M3Button>
      </article>
    </div>
  );
}
