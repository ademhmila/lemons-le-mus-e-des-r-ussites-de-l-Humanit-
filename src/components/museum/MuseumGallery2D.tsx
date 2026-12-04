'use client';

import React, { useMemo, useState } from 'react';
import type { ArcadeSlotConfig } from '@/arcade/types';
import type { ExhibitItem, HallId } from '@/data/types';
import { HALLS, getHallById } from '@/data/halls';
import { EXHIBITS, FUTURE_EXHIBITS, SEED_EPHEMERAL_EXHIBIT } from '@/data/exhibits';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useMuseum } from '@/store/MuseumContext';
import { M3Chip } from '@/components/m3/M3Chip';
import { M3Button } from '@/components/m3/M3Button';

export function MuseumGallery2D({
  locale,
  dict,
  arcadeSlots = [],
  onOpenArcade,
  onSelectExhibit,
  onTeleportExhibit,
  onOpenPropose,
}: {
  locale: Locale;
  dict: Dictionary;
  arcadeSlots?: ArcadeSlotConfig[];
  onOpenArcade?: (slug: string) => void;
  onSelectExhibit: (exhibit: ExhibitItem) => void;
  onTeleportExhibit?: (exhibit: ExhibitItem) => void;
  onOpenPropose: () => void;
}) {
  const { restoredIds, ephemeralExhibits } = useMuseum();
  const [query, setQuery] = useState('');
  const [hallFilter, setHallFilter] = useState<HallId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'restored' | 'fading' | 'ephemeral'>('all');

  const allItems = useMemo(
    () => [...ephemeralExhibits, SEED_EPHEMERAL_EXHIBIT, ...EXHIBITS],
    [ephemeralExhibits],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((item) => {
      if (hallFilter !== 'all' && item.hallId !== hallFilter) return false;

      const isRestored = item.era !== 'future' || restoredIds.includes(item.id);
      if (statusFilter === 'restored' && !isRestored) return false;
      if (statusFilter === 'fading' && isRestored) return false;
      if (statusFilter === 'ephemeral' && item.era !== 'ephemeral') return false;

      if (!q) return true;
      return (
        item.title[locale].toLowerCase().includes(q) ||
        item.tagline[locale].toLowerCase().includes(q) ||
        String(item.year).includes(q)
      );
    });
  }, [allItems, hallFilter, statusFilter, query, locale, restoredIds]);

  const progressPct = Math.round(
    (restoredIds.length / Math.max(1, FUTURE_EXHIBITS.length)) * 100,
  );

  return (
    <section className="@container max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-16">
      {/* Compact Hero + Restoration Progress */}
      <div className="m3-surface-card p-4 sm:p-6 mb-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="m3-headline-medium m-0 [text-wrap:balance]">{dict.gallery2d.title}</h1>
            <p className="m3-body-medium opacity-80 mt-1 mb-0 max-w-2xl [text-wrap:pretty]">
              {dict.gallery2d.subtitle}
            </p>
          </div>
          <M3Button variant="filled" icon="add" onClick={onOpenPropose}>
            {dict.hud.proposeSuccess}
          </M3Button>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 m3-label-large">
            <span>{dict.hud.memoryCounter}</span>
            <span style={{ color: 'var(--md-sys-color-secondary)' }}>
              {restoredIds.length} / {FUTURE_EXHIBITS.length} ({progressPct}%)
            </span>
          </div>
          <div
            className="w-full h-2.5 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--md-sys-color-surface-container-highest)' }}
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={dict.hud.memoryCounter}
          >
            <div
              className="h-full rounded-full transition-[width] duration-300"
              style={{
                width: `${progressPct}%`,
                backgroundColor: 'var(--md-sys-color-secondary)',
              }}
            />
          </div>
        </div>

        {arcadeSlots.length > 0 && onOpenArcade ? (
          <div className="pt-2" style={{ borderTop: '1px solid var(--md-sys-color-outline-variant)' }}>
            <p className="m3-label-medium opacity-75 m-0 mb-2">{dict.minimap.defiPortals}</p>
            <div className="flex flex-wrap gap-2">
              {arcadeSlots.map((slotCfg) => (
                <M3Button
                  key={slotCfg.slug}
                  variant={slotCfg.status === 'online' ? 'tonal' : 'outlined'}
                  icon={slotCfg.icon}
                  onClick={() => onOpenArcade(slotCfg.slug)}
                  className="chronos-accent-ink !min-h-[38px]"
                  style={{ '--chronos-accent': slotCfg.accentColor } as React.CSSProperties}
                >
                  #{slotCfg.slot} {slotCfg.title[locale]}
                </M3Button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Compact Sticky-Friendly Search & Filter Bar */}
      <div className="m3-surface-glass rounded-3xl p-3.5 sm:p-4 mb-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <input
            type="search"
            aria-label={dict.gallery2d.searchPlaceholder}
            placeholder={dict.gallery2d.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="m3-input flex-1 min-w-[200px]"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <M3Chip
              label={dict.gallery2d.filterAll}
              selected={statusFilter === 'all'}
              onClick={() => setStatusFilter('all')}
            />
            <M3Chip
              label={dict.gallery2d.filterRestored}
              selected={statusFilter === 'restored'}
              onClick={() => setStatusFilter('restored')}
            />
            <M3Chip
              label={dict.gallery2d.filterFading}
              selected={statusFilter === 'fading'}
              onClick={() => setStatusFilter('fading')}
            />
            <M3Chip
              label={dict.gallery2d.filterEphemeral}
              selected={statusFilter === 'ephemeral'}
              onClick={() => setStatusFilter('ephemeral')}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div
            role="region"
            aria-label={dict.ui.hallsTitle}
            tabIndex={0}
            className="flex items-center gap-2 overflow-x-auto pb-0.5 min-w-0 flex-1"
            style={{ scrollbarWidth: 'none' }}
          >
            <M3Chip
              label={dict.gallery2d.filterAll}
              selected={hallFilter === 'all'}
              onClick={() => setHallFilter('all')}
              className="whitespace-nowrap shrink-0"
            />
            {HALLS.map((h) => (
              <M3Chip
                key={h.id}
                label={h.title[locale].split(',')[0].split('&')[0].trim()}
                selected={hallFilter === h.id}
                onClick={() => setHallFilter(h.id)}
                className="whitespace-nowrap shrink-0"
              />
            ))}
          </div>
          <span
            className="px-3 py-1 rounded-full m3-label-medium shrink-0"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-highest)',
              color: 'var(--md-sys-color-on-surface)',
            }}
          >
            {filtered.length} {dict.gallery2d.resultsCount}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="m3-surface-card p-8 text-center">
          <p className="m3-body-large opacity-80 m-0">{dict.gallery2d.emptyResults}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const isRestored = item.era !== 'future' || restoredIds.includes(item.id);
            const hall = getHallById(item.hallId);
            return (
              <article
                key={item.id}
                className="m3-surface-card m3-card-interactive p-5 flex flex-col justify-between gap-4"
                style={{ borderTop: `4px solid ${item.accentColor}` }}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <span
                      className="m3-label-large chronos-accent-ink"
                      style={{ '--chronos-accent': item.accentColor } as React.CSSProperties}
                    >
                      {item.year}
                    </span>
                    <span
                      className="px-2.5 py-0.5 rounded-full m3-label-medium"
                      style={{
                        backgroundColor: isRestored
                          ? 'var(--md-sys-color-secondary-container)'
                          : 'var(--md-sys-color-tertiary-container)',
                        color: isRestored
                          ? 'var(--md-sys-color-on-secondary-container)'
                          : 'var(--md-sys-color-on-tertiary-container)',
                      }}
                    >
                      {item.era === 'ephemeral'
                        ? dict.exhibit.ephemeralBadge
                        : isRestored
                          ? dict.exhibit.restoredBadge
                          : dict.exhibit.futureBadge}
                    </span>
                  </div>
                  {hall ? (
                    <p
                      className="m3-label-medium m-0 mb-1 chronos-accent-ink"
                      style={{ '--chronos-accent': hall.color } as React.CSSProperties}
                    >
                      {hall.title[locale]}
                    </p>
                  ) : null}
                  <h2 className="m3-title-large m-0 mb-1.5">{item.title[locale]}</h2>
                  <p className="m3-body-medium opacity-85 m-0">{item.tagline[locale]}</p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <M3Button
                    variant={isRestored ? 'tonal' : 'filled'}
                    icon="eye"
                    onClick={() => onSelectExhibit(item)}
                    className="flex-1"
                  >
                    {isRestored ? dict.hud.inspectExhibit : dict.exhibit.restoreHeading}
                  </M3Button>
                  {onTeleportExhibit ? (
                    <M3Button
                      variant="outlined"
                      icon="compass"
                      aria-label={`${dict.exhibit.teleportHere}: ${item.title[locale]}`}
                      onClick={() => onTeleportExhibit(item)}
                      className="!px-3"
                    >
                      3D
                    </M3Button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
