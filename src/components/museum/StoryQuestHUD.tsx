'use client';

import React, { useMemo, useState } from 'react';
import type { Locale } from '@/i18n/config';
import { M3Button } from '@/components/m3/M3Button';
import { M3Icon, type M3IconName } from '@/components/m3/M3Icon';

export interface StoryStage {
  id: string;
  title: string;
  narrative: string;
  objective: string;
  done: boolean;
  icon: M3IconName;
  actionLabel: string;
  onGo: () => void;
}

interface StoryQuestHUDProps {
  locale: Locale;
  isSquad: boolean;
  squadCount: number;
  restoredCount: number;
  ephemeralCount: number;
  arcadePlayed: boolean;
  oracleVisited: boolean;
  loungeSeated: boolean;
  onGoToHall: () => void;
  onGoToAtari: () => void;
  onGoToOracle: () => void;
  onGoToLounge: () => void;
}

const COPY: Record<
  Locale,
  {
    questTitle: string;
    soloBadge: string;
    squadBadge: string;
    completedTitle: string;
    completedDesc: string;
    stagePrefix: string;
    stages: Array<{
      id: string;
      title: string;
      narrative: string;
      objective: string;
      actionLabel: string;
    }>;
  }
> = {
  fr: {
    questTitle: 'Histoire 2046',
    soloBadge: 'Solo • 1 Fauteuil TV',
    squadBadge: 'Escouade',
    completedTitle: 'Futur 2046 Stabilisé !',
    completedDesc: 'Votre musée des réussites est gravé dans la mémoire de l’Humanité.',
    stagePrefix: 'Étape',
    stages: [
      {
        id: 'memories',
        title: 'Réveil dans la Rotonde',
        narrative: 'Votre voyage vers 2046 s’efface déjà. Rallumez les premières inventions du futur.',
        objective: 'Restaurer 2 expositions (hologrammes)',
        actionLabel: 'Salles',
      },
      {
        id: 'atari',
        title: 'Les 5 Bornes Atari',
        narrative: 'Les prototypes jouables des équipes 2026 tournent sur les bornes de la Rotonde.',
        objective: 'Lancer au moins 1 jeu Atari',
        actionLabel: 'Atari #1',
      },
      {
        id: 'oracle',
        title: 'Oracle & Exposition Éphémère',
        narrative: 'Interrogez le Monolithe d’Or ou déposez votre propre invention pour 2046.',
        objective: 'Consulter l’Oracle ou ajouter 1 œuvre',
        actionLabel: 'Oracle',
      },
      {
        id: 'lounge',
        title: 'Conseil du Salon IA & TV',
        narrative: 'Asseyez-vous face au Grand Écran 3D pour sceller la trajectoire de 2046.',
        objective: 'S’asseoir dans le Salon TV 3D',
        actionLabel: 'Salon TV',
      },
    ],
  },
  en: {
    questTitle: '2046 Story',
    soloBadge: 'Solo • 1 TV Chair',
    squadBadge: 'Squad',
    completedTitle: '2046 Future Stabilized!',
    completedDesc: 'Your museum of human achievements is now preserved for 2026 & beyond.',
    stagePrefix: 'Stage',
    stages: [
      {
        id: 'memories',
        title: 'Rotunda Awakening',
        narrative: 'Your glimpse of 2046 is fading. Reignite the first future inventions.',
        objective: 'Restore 2 holographic exhibits',
        actionLabel: 'Halls',
      },
      {
        id: 'atari',
        title: 'The 5 Atari Cabinets',
        narrative: 'Playable prototypes forged by 2026 Nuitudiants await on the Rotunda arcades.',
        objective: 'Launch at least 1 Atari game',
        actionLabel: 'Atari #1',
      },
      {
        id: 'oracle',
        title: 'Oracle & Ephemeral Bay',
        narrative: 'Query the Golden Monolith or submit your own 2046 invention.',
        objective: 'Visit the Oracle or add 1 exhibit',
        actionLabel: 'Oracle',
      },
      {
        id: 'lounge',
        title: 'AI & TV Lounge Finale',
        narrative: 'Take your seat facing the Giant 3D TV to lock in the 2046 timeline.',
        objective: 'Sit in the 3D TV Lounge',
        actionLabel: 'TV Lounge',
      },
    ],
  },
  ar: {
    questTitle: 'قصة 2046',
    soloBadge: 'فردي • كرسي واحد',
    squadBadge: 'فريق',
    completedTitle: 'تم تثبيت مستقبل 2046!',
    completedDesc: 'متحف إنجازات البشرية أصبح محفوظاً لإلهام الأجيال القادمة.',
    stagePrefix: 'المرحلة',
    stages: [
      {
        id: 'memories',
        title: 'الاستيقاظ في القاعة',
        narrative: 'ذكرياتك من عام 2046 تتلاشى بسرعة. أعد إضاءة أولى اختراعات المستقبل.',
        objective: 'استعد معروضَين اثنين',
        actionLabel: 'القاعات',
      },
      {
        id: 'atari',
        title: 'أجهزة أتاري الـ 5',
        narrative: 'ألعاب وتحديات الفرق المشاركة تعمل مباشرة على أجهزة أتاري في القاعة.',
        objective: 'شغّل لعبة أتاري واحدة على الأقل',
        actionLabel: 'أتاري #1',
      },
      {
        id: 'oracle',
        title: 'العراف والمعرض المؤقت',
        narrative: 'استشر المسلة الذهبية أو أضف اختراعك الخاص لعام 2046.',
        objective: 'زُر العراف أو أضف معروضاً مؤقتاً',
        actionLabel: 'العراف',
      },
      {
        id: 'lounge',
        title: 'ختام صالة التلفاز 3D',
        narrative: 'اجلس على كرسيك (أو كراسي الفريق) أمام الشاشة العملاقة لتثبيت المستقبل.',
        objective: 'اجلس في صالة التلفاز 3D',
        actionLabel: 'صالة TV',
      },
    ],
  },
};

export function StoryQuestHUD({
  locale,
  isSquad,
  squadCount,
  restoredCount,
  ephemeralCount,
  arcadePlayed,
  oracleVisited,
  loungeSeated,
  onGoToHall,
  onGoToAtari,
  onGoToOracle,
  onGoToLounge,
}: StoryQuestHUDProps) {
  const [expanded, setExpanded] = useState(false);
  const copy = COPY[locale];

  const stages: StoryStage[] = useMemo(() => {
    const doneFlags = [
      restoredCount >= 2,
      arcadePlayed,
      oracleVisited || ephemeralCount >= 1,
      loungeSeated,
    ];
    const icons: M3IconName[] = ['sparkle', 'sports_esports', 'bolt', 'tv'];
    const actions = [onGoToHall, onGoToAtari, onGoToOracle, onGoToLounge];

    return copy.stages.map((s, idx) => ({
      ...s,
      done: doneFlags[idx],
      icon: icons[idx],
      onGo: actions[idx],
    }));
  }, [
    copy.stages,
    restoredCount,
    arcadePlayed,
    oracleVisited,
    ephemeralCount,
    loungeSeated,
    onGoToHall,
    onGoToAtari,
    onGoToOracle,
    onGoToLounge,
  ]);

  const completedCount = stages.filter((s) => s.done).length;
  const activeIndex = stages.findIndex((s) => !s.done);
  const currentStage = activeIndex >= 0 ? stages[activeIndex] : stages[stages.length - 1];
  const allDone = completedCount === stages.length;

  return (
    <div className="relative self-start w-[min(320px,calc(100vw-24px))] pointer-events-auto">
      {/* Compact Trigger Pill */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="m3-surface-glass rounded-2xl px-3 py-2 flex items-center gap-2.5 text-start cursor-pointer border transition-transform hover:scale-[1.01] w-full"
        style={{
          borderColor: allDone ? 'var(--md-sys-color-secondary)' : 'var(--md-sys-color-outline-variant)',
        }}
      >
        <span
          className="flex items-center justify-center w-8 h-8 rounded-xl shrink-0"
          style={{
            backgroundColor: allDone
              ? 'var(--md-sys-color-secondary-container)'
              : 'var(--md-sys-color-primary-container)',
            color: allDone
              ? 'var(--md-sys-color-on-secondary-container)'
              : 'var(--md-sys-color-on-primary-container)',
          }}
        >
          <M3Icon name={allDone ? 'celebration' : currentStage.icon} size={18} />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="m3-label-medium font-semibold" style={{ color: 'var(--md-sys-color-primary)' }}>
              {copy.questTitle} • {completedCount}/4
            </span>
            <span
              className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                color: 'var(--md-sys-color-on-surface-variant)',
              }}
            >
              {isSquad ? `${copy.squadBadge} (${squadCount})` : copy.soloBadge}
            </span>
          </div>
          <p className="m3-body-medium m-0 truncate font-medium">
            {allDone ? copy.completedTitle : `${copy.stagePrefix} ${activeIndex + 1}: ${currentStage.title}`}
          </p>
        </div>

        <M3Icon name={expanded ? 'arrow_up' : 'arrow_down'} size={18} />
      </button>

      {/* Expandable 4-Stage Story Panel */}
      {expanded ? (
        <div
          className="m3-surface-glass absolute top-full mt-2 start-0 z-30 w-full rounded-2xl p-3 flex flex-col gap-2.5 shadow-xl max-h-[60dvh] overflow-y-auto"
          style={{ border: '1px solid var(--md-sys-color-outline-variant)' }}
        >
          {allDone ? (
            <div
              className="p-2.5 rounded-xl"
              style={{
                backgroundColor: 'var(--md-sys-color-secondary-container)',
                color: 'var(--md-sys-color-on-secondary-container)',
              }}
            >
              <p className="m3-label-large m-0">{copy.completedTitle}</p>
              <p className="m3-body-medium m-0 mt-0.5 opacity-90">{copy.completedDesc}</p>
            </div>
          ) : (
            <p className="m3-body-medium opacity-85 m-0">{currentStage.narrative}</p>
          )}

          <div className="flex flex-col gap-1.5">
            {stages.map((st, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl"
                  style={{
                    backgroundColor: isCurrent
                      ? 'var(--md-sys-color-primary-container)'
                      : 'var(--md-sys-color-surface-container)',
                    color: isCurrent
                      ? 'var(--md-sys-color-on-primary-container)'
                      : 'var(--md-sys-color-on-surface)',
                    opacity: st.done ? 0.72 : 1,
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <M3Icon name={st.done ? 'check' : st.icon} size={18} />
                    <div className="min-w-0">
                      <p className="m3-label-medium m-0 truncate font-semibold">
                        {idx + 1}. {st.title}
                      </p>
                      <p className="text-[11px] opacity-80 m-0 truncate">{st.objective}</p>
                    </div>
                  </div>
                  {!st.done ? (
                    <M3Button
                      variant="tonal"
                      onClick={() => {
                        setExpanded(false);
                        st.onGo();
                      }}
                      className="!min-h-[30px] !px-2.5 !text-xs shrink-0"
                    >
                      {st.actionLabel}
                    </M3Button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
