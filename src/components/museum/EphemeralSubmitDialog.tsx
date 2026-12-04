'use client';

import React, { useId, useState } from 'react';
import type { ExhibitItem, HallId } from '@/data/types';
import { getEphemeralSlotPosition, HALLS } from '@/data/halls';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useMuseum } from '@/store/MuseumContext';
import { M3Dialog } from '@/components/m3/M3Dialog';
import { M3Button } from '@/components/m3/M3Button';

export function EphemeralSubmitDialog({
  open,
  locale,
  dict,
  onClose,
  onCreate,
}: {
  open: boolean;
  locale: Locale;
  dict: Dictionary;
  onClose: () => void;
  onCreate: (item: ExhibitItem) => void;
}) {
  const { ephemeralExhibits } = useMuseum();
  const [title, setTitle] = useState('');
  const [year, setYear] = useState(2035);
  const [hallId, setHallId] = useState<HallId>('tech');
  const [author, setAuthor] = useState('');
  const [story, setStory] = useState('');

  const titleId = useId();
  const yearId = useId();
  const hallIdField = useId();
  const authorId = useId();
  const storyId = useId();
  const storyHintId = useId();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !story.trim()) return;

    const hall = HALLS.find((h) => h.id === hallId) ?? HALLS[2];
    const cleanTitle = title.trim();
    const cleanStory = story.trim();
    const cleanAuthor = author.trim() || 'Nuitudiant 2026';

    const newItem: ExhibitItem = {
      id: `ephemeral-${Date.now()}`,
      year: Math.max(2027, Math.min(2046, Number(year) || 2035)),
      era: 'ephemeral',
      hallId,
      sculptureType: 'hologram',
      position: getEphemeralSlotPosition(ephemeralExhibits.length),
      accentColor: hall.color,
      author: cleanAuthor,
      title: { fr: cleanTitle, en: cleanTitle, ar: cleanTitle },
      tagline: { fr: cleanStory.slice(0, 88), en: cleanStory.slice(0, 88), ar: cleanStory.slice(0, 88) },
      story: { fr: cleanStory, en: cleanStory, ar: cleanStory },
      impact: {
        fr: hall.subtitle.fr,
        en: hall.subtitle.en,
        ar: hall.subtitle.ar,
      },
    };

    onCreate(newItem);
    setTitle('');
    setStory('');
    setAuthor('');
    onClose();
  };

  return (
    <M3Dialog
      open={open}
      onClose={onClose}
      title={dict.ephemeral.title}
      closeLabel={dict.ephemeral.cancel}
    >
      <p className="m3-body-medium opacity-85 mb-4 mt-0">{dict.ephemeral.subtitle}</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="m3-field">
          <label htmlFor={titleId} className="m3-label-large">
            {dict.ephemeral.fieldTitle}
          </label>
          <input
            id={titleId}
            type="text"
            required
            maxLength={70}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="m3-input"
            autoFocus
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="m3-field">
            <label htmlFor={yearId} className="m3-label-large">
              {dict.ephemeral.fieldYear}
            </label>
            <input
              id={yearId}
              type="number"
              min={2027}
              max={2046}
              required
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="m3-input"
            />
          </div>

          <div className="m3-field">
            <label htmlFor={hallIdField} className="m3-label-large">
              {dict.ephemeral.fieldHall}
            </label>
            <select
              id={hallIdField}
              value={hallId}
              onChange={(e) => setHallId(e.target.value as HallId)}
              className="m3-select"
            >
              {HALLS.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.title[locale]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="m3-field">
          <label htmlFor={authorId} className="m3-label-large">
            {dict.ephemeral.fieldAuthor}
          </label>
          <input
            id={authorId}
            type="text"
            maxLength={48}
            autoComplete="name"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            className="m3-input"
          />
        </div>

        <div className="m3-field">
          <label htmlFor={storyId} className="m3-label-large">
            {dict.ephemeral.fieldStory}
          </label>
          <span id={storyHintId} className="m3-label-medium opacity-75">
            {dict.ephemeral.hintStory}
          </span>
          <textarea
            id={storyId}
            required
            maxLength={320}
            aria-describedby={storyHintId}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            className="m3-textarea"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <M3Button variant="text" onClick={onClose}>
            {dict.ephemeral.cancel}
          </M3Button>
          <M3Button type="submit" variant="filled" icon="sparkle">
            {dict.ephemeral.submit}
          </M3Button>
        </div>
      </form>
    </M3Dialog>
  );
}
