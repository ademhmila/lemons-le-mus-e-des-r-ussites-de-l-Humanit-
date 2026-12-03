'use client';

import React, { useMemo, useState } from 'react';
import type { ExhibitItem, HallId } from '@/data/types';
import { HALLS } from '@/data/halls';
import { EXHIBITS, SEED_EPHEMERAL_EXHIBIT } from '@/data/exhibits';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useMuseum } from '@/store/MuseumContext';
import { M3Chip } from '@/components/m3/M3Chip';
import { M3Button } from '@/components/m3/M3Button';

export function MuseumGallery2D({
  locale,
  dict,
  onSelectExhibit,
  onOpenPropose,
}: {
  locale: Locale;
  dict: Dictionary;
  onSelectExhibit: (exhibit: ExhibitItem) => void;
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

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-24 pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="m3-headline-large m-0">{dict.gallery2d.title}</h1>
          <p className="m3-body-large opacity-80 mt-1 mb-0">{dict.gallery2d.subtitle}</p>
        </div>
        <M3Button variant="filled" icon="add" onClick={onOpenPropose}>
          {dict.hud.proposeSuccess}
        </M3Button>
      </div>

      <div className="flex flex-col gap-3 mb-6">
        <input
          type="search"
          aria-label={dict.gallery2d.searchPlaceholder}
          placeholder={dict.gallery2d.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="m3-input max-w-md"
        />

        <div className="flex flex-wrap gap-2">
          <M3Chip
            label={dict.gallery2d.filterAll}
            selected={hallFilter === 'all'}
            onClick={() => setHallFilter('all')}
          />
          {HALLS.map((h) => (
            <M3Chip
              key={h.id}
              label={h.title[locale]}
              selected={hallFilter === h.id}
              onClick={() => setHallFilter(h.id)}
            />
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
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

      {filtered.length === 0 ? (
        <div className="m3-surface-card p-8 text-center">
          <p className="m3-body-large opacity-80 m-0">{dict.gallery2d.emptyResults}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const isRestored = item.era !== 'future' || restoredIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="m3-surface-card p-5 flex flex-col justify-between gap-4"
                style={{ borderTop: `4px solid ${item.accentColor}` }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="m3-label-large" style={{ color: item.accentColor }}>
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
                  <h2 className="m3-title-large m-0 mb-1.5">{item.title[locale]}</h2>
                  <p className="m3-body-medium opacity-85 m-0">{item.tagline[locale]}</p>
                </div>

                <M3Button
                  variant={isRestored ? 'tonal' : 'filled'}
                  icon="eye"
                  onClick={() => onSelectExhibit(item)}
                >
                  {isRestored ? dict.hud.inspectExhibit : dict.exhibit.restoreHeading}
                </M3Button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
