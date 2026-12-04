'use client';

import React, { useRef } from 'react';
import type { ArcadeSlotConfig } from '@/arcade/types';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useNativeDialog } from '@/components/m3/useNativeDialog';
import { ArcadeCabinetScreen } from './ArcadeCabinetScreen';

interface AtariArcadeModalProps {
  open: boolean;
  slots: ArcadeSlotConfig[];
  activeSlug: string | null;
  locale: Locale;
  dict: Dictionary;
  onSelectSlot: (slug: string) => void;
  onSlotsUpdated: (nextSlots: ArcadeSlotConfig[]) => void;
  onClose: () => void;
}

/**
 * Full-screen / modal Atari Arcade Cabinet overlay inside the 3D & 2D Museum.
 * Uses native <dialog>.showModal() so keyboard focus, backdrop, and overscroll work
 * cleanly on PC, Tablet, and Mobile without leaving the multiplayer museum session.
 */
export function AtariArcadeModal({
  open,
  slots,
  activeSlug,
  locale,
  dict,
  onSelectSlot,
  onSlotsUpdated,
  onClose,
}: AtariArcadeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useNativeDialog(dialogRef, open, onClose);

  const activeSlot = slots.find((s) => s.slug === activeSlug) ?? slots[0];

  return (
    <dialog
      ref={dialogRef}
      aria-label={activeSlot ? activeSlot.title[locale] : dict.defis.hubTitle}
      className="m3-dialog m3-atari-dialog"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {open && activeSlot ? (
        <ArcadeCabinetScreen
          slots={slots}
          activeSlot={activeSlot}
          locale={locale}
          dict={dict}
          onSelectSlot={onSelectSlot}
          onSlotsUpdated={onSlotsUpdated}
          onExit={() => dialogRef.current?.close()}
          exitLabel={dict.defis.backToMuseum}
        />
      ) : null}
    </dialog>
  );
}
