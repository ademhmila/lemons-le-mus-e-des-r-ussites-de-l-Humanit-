'use client';

import React, { useId, useState } from 'react';
import type { ExhibitItem } from '@/data/types';
import { getEphemeralSlotPosition } from '@/data/halls';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useMuseum } from '@/store/MuseumContext';
import { M3Dialog } from '@/components/m3/M3Dialog';
import { M3Button } from '@/components/m3/M3Button';
import { M3Chip } from '@/components/m3/M3Chip';
import { soundEngine } from '@/engine/SoundEngine';

interface OracleVision {
  title: string;
  year: number;
  story: string;
  isEasterEgg: boolean;
}

function synthesizeOracleVision(prompt: string, locale: Locale): OracleVision {
  const clean = prompt.trim();
  const lower = clean.toLowerCase();
  const isEasterEgg =
    lower.includes('2006') ||
    lower.includes('nuitinfo') ||
    lower.includes('nuit de l') ||
    lower === '20';

  if (isEasterEgg) {
    return {
      year: 2026,
      isEasterEgg: true,
      title:
        locale === 'ar'
          ? 'شعلة 20 عاماً من ليلة المعلوماتية (2006–2026)'
          : locale === 'en'
            ? '20th Edition Anniversary Beacon (2006–2026)'
            : 'Balise des 20 Ans de La Nuit de l’Info (2006–2026)',
      story:
        locale === 'ar'
          ? 'احتفاءً بعشرين سنة من الإبداع الطلابي والمشاريع الحرة من 2006 إلى 2046، تضيء القاعة المركزية بالنجوم الذهبية!'
          : locale === 'en'
            ? 'Celebrating 20 years of student open-source magic from 2006 to 2046 — golden stars illuminate the Rotunda!'
            : 'En hommage à vingt ans de créativité étudiante et de logiciel libre (2006–2046), les étoiles d’or illuminent la Rotonde !',
    };
  }

  const hash = [...clean].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const year = 2029 + (hash % 18); // 2029..2046

  if (locale === 'ar') {
    return {
      year,
      isEasterEgg: false,
      title: `${clean} — ابتكار ${year}`,
      story: `في رؤية ${year}، تحوّلت فكرة «${clean}» بفضل الوكلاء الأذكياء والطاقة النظيفة إلى مشروع مفتوح المصدر يخدم الإنسان والطبيعة معاً.`,
    };
  }
  if (locale === 'en') {
    return {
      year,
      isEasterEgg: false,
      title: `${clean} — ${year} Breakthrough`,
      story: `Glimpsed in ${year}: "${clean}" evolved into an open-source, clean-energy human triumph designed collaboratively to improve daily life.`,
    };
  }
  return {
    year,
    isEasterEgg: false,
    title: `${clean} — Réussite ${year}`,
    story: `Aperçue en ${year} : l’idée « ${clean} » est devenue une innovation sobre, ouverte et solidaire au service du bien commun.`,
  };
}

export function OracleDialog({
  open,
  locale,
  dict,
  onClose,
  onSpawnExhibit,
  onEasterEgg,
}: {
  open: boolean;
  locale: Locale;
  dict: Dictionary;
  onClose: () => void;
  onSpawnExhibit: (item: ExhibitItem) => void;
  onEasterEgg: () => void;
}) {
  const { ephemeralExhibits } = useMuseum();
  const [prompt, setPrompt] = useState('');
  const [vision, setVision] = useState<OracleVision | null>(null);
  const inputId = useId();

  const runOracle = (text: string) => {
    if (!text.trim()) return;
    const res = synthesizeOracleVision(text, locale);
    setVision(res);
    if (res.isEasterEgg) {
      onEasterEgg();
    } else {
      soundEngine.playRestoreChord();
    }
  };

  const handleMaterialize = () => {
    if (!vision) return;
    const item: ExhibitItem = {
      id: `oracle-${Date.now()}`,
      year: vision.year,
      era: 'ephemeral',
      hallId: 'tech',
      sculptureType: 'hologram',
      position: getEphemeralSlotPosition(ephemeralExhibits.length),
      accentColor: vision.isEasterEgg ? '#FFD166' : '#53DBC9',
      author: 'Oracle 2046',
      title: { fr: vision.title, en: vision.title, ar: vision.title },
      tagline: { fr: vision.story.slice(0, 88), en: vision.story.slice(0, 88), ar: vision.story.slice(0, 88) },
      story: { fr: vision.story, en: vision.story, ar: vision.story },
      impact: { fr: vision.story, en: vision.story, ar: vision.story },
    };
    onSpawnExhibit(item);
    setPrompt('');
    setVision(null);
    onClose();
  };

  return (
    <M3Dialog
      open={open}
      onClose={onClose}
      title={dict.oracle.title}
      closeLabel={dict.exhibit.close}
    >
      <div className="flex flex-col gap-4">
        <p className="m3-body-medium opacity-85 m-0">{dict.oracle.subtitle}</p>

        <div className="flex flex-wrap gap-2">
          {dict.oracle.quickPrompts.map((qp) => (
            <M3Chip
              key={qp}
              label={qp}
              icon="sparkle"
              onClick={() => {
                setPrompt(qp);
                runOracle(qp);
              }}
            />
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runOracle(prompt);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <label htmlFor={inputId} className="visually-hidden">
            {dict.oracle.placeholder}
          </label>
          <input
            id={inputId}
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={dict.oracle.placeholder}
            className="m3-input flex-1"
            maxLength={80}
            autoFocus
          />
          <M3Button type="submit" variant="filled" icon="terminal">
            {dict.oracle.generateBtn}
          </M3Button>
        </form>

        {vision ? (
          <div
            className="p-4 rounded-2xl flex flex-col gap-3"
            style={{
              backgroundColor: vision.isEasterEgg
                ? 'var(--md-sys-color-tertiary-container)'
                : 'var(--md-sys-color-surface-container-low)',
              color: vision.isEasterEgg
                ? 'var(--md-sys-color-on-tertiary-container)'
                : 'var(--md-sys-color-on-surface)',
              border: '1px solid var(--md-sys-color-outline-variant)',
            }}
          >
            {vision.isEasterEgg ? (
              <span className="m3-label-large">{dict.oracle.easterEggTitle}</span>
            ) : null}
            <h2 className="m3-title-large m-0">{vision.title}</h2>
            <p className="m3-body-medium m-0 opacity-90">{vision.story}</p>
            <div className="flex justify-end">
              <M3Button variant="tertiary" icon="sparkle" onClick={handleMaterialize}>
                {dict.oracle.materializeBtn}
              </M3Button>
            </div>
          </div>
        ) : null}
      </div>
    </M3Dialog>
  );
}
