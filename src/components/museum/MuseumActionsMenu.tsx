'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import type { HallId } from '@/data/types';
import { HALLS } from '@/data/halls';
import { M3Icon } from '@/components/m3/M3Icon';

interface MuseumActionsMenuProps {
  locale: Locale;
  dict: Dictionary;
  viewMode: '3d' | '2d';
  activeHallId: HallId | 'rotunda';
  tourActive: boolean;
  showHints: boolean;
  onToggleTour: () => void;
  onOpenMinimap: () => void;
  onOpenPropose: () => void;
  onOpenPassport: () => void;
  onOpenWelcome: () => void;
  onToggleHints: () => void;
  onTeleport: (x: number, z: number, yaw: number) => void;
}

/**
 * Compact popup menu built per Modern Web Guidance `menu`:
 * - `commandfor` + `command="toggle-popover"` (with progressive click fallback)
 * - `<div focusgroup="menu nomemory" aria-labelledby=...>` nested inside `[popover="auto"]`
 * - CSS Anchor Positioning + Arrow/Home/End/Escape handling
 */
export function MuseumActionsMenu({
  locale,
  dict,
  viewMode,
  activeHallId,
  tourActive,
  showHints,
  onToggleTour,
  onOpenMinimap,
  onOpenPropose,
  onOpenPassport,
  onOpenWelcome,
  onToggleHints,
  onTeleport,
}: MuseumActionsMenuProps) {
  const uid = useId().replace(/:/g, '');
  const triggerId = `museum-actions-trigger-${uid}`;
  const menuId = `museum-actions-menu-${uid}`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const openedByKeyboardRef = useRef(false);

  const getItems = () => {
    const group = groupRef.current;
    if (!group) return [];
    return Array.from(group.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
  };

  useEffect(() => {
    const pop = popoverRef.current;
    const trigger = triggerRef.current;
    if (!pop || !trigger) return;

    const onToggle = (e: Event) => {
      const ev = e as ToggleEvent;
      const nowOpen = ev.newState === 'open';
      setIsOpen(nowOpen);
      if (nowOpen) {
        if (openedByKeyboardRef.current) {
          getItems()[0]?.focus();
          openedByKeyboardRef.current = false;
        }
      } else {
        openedByKeyboardRef.current = false;
      }
    };

    const onTriggerKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        openedByKeyboardRef.current = true;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (!pop.matches(':popover-open')) pop.showPopover?.();
          else getItems()[0]?.focus();
        }
      }
    };

    const onMenuKeyDown = (e: KeyboardEvent) => {
      const items = getItems();
      if (!items.length) return;
      const cur = document.activeElement as HTMLButtonElement | null;
      const idx = cur ? items.indexOf(cur) : -1;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        items[(idx + 1) % items.length]?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length]?.focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0]?.focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1]?.focus();
      } else if (e.key === 'Tab') {
        pop.hidePopover?.();
      }
    };

    pop.addEventListener('toggle', onToggle);
    pop.addEventListener('keydown', onMenuKeyDown);
    trigger.addEventListener('keydown', onTriggerKeyDown);
    return () => {
      pop.removeEventListener('toggle', onToggle);
      pop.removeEventListener('keydown', onMenuKeyDown);
      trigger.removeEventListener('keydown', onTriggerKeyDown);
    };
  }, []);

  const closeAndRun = (fn: () => void) => {
    popoverRef.current?.hidePopover?.();
    fn();
  };

  const handleFallbackClick = () => {
    // Only run manual toggle when the browser does not handle `command="toggle-popover"`.
    if (typeof HTMLButtonElement !== 'undefined' && 'commandForElement' in HTMLButtonElement.prototype) return;
    const pop = popoverRef.current;
    if (!pop) return;
    if (pop.matches(':popover-open')) pop.hidePopover?.();
    else pop.showPopover?.();
  };

  return (
    <div className="relative inline-flex">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={dict.ui.moreBtn}
        title={dict.ui.moreBtn}
        onClick={handleFallbackClick}
        className="m3-btn m3-btn--elevated !min-h-[42px] !min-w-[42px] !px-2.5"
        style={
          isOpen
            ? {
                backgroundColor: 'var(--md-sys-color-secondary-container)',
                color: 'var(--md-sys-color-on-secondary-container)',
              }
            : undefined
        }
        {...({ commandfor: menuId, command: 'toggle-popover' } as Record<string, string>)}
      >
        <M3Icon name="more_vert" size={20} />
      </button>

      {/* Placed directly after its trigger per Modern Web Guidance `menu` */}
      <div ref={popoverRef} id={menuId} popover="auto" className="m3-popup-menu">
        <div
          ref={groupRef}
          aria-labelledby={triggerId}
          className="flex flex-col gap-0.5"
          {...({ focusgroup: 'menu nomemory' } as Record<string, string>)}
        >
          <p role="presentation" className="m3-label-medium opacity-65 px-3 pt-1 pb-0.5 m-0">{dict.ui.actionsTitle}</p>

          <button type="button" className="m3-menu-item" onClick={() => closeAndRun(onToggleTour)}>
            <M3Icon name={tourActive ? 'pause' : 'play'} size={19} />
            <span>{tourActive ? dict.hud.stopTour : dict.hud.guidedTour}</span>
          </button>

          <button type="button" className="m3-menu-item" onClick={() => closeAndRun(onOpenMinimap)}>
            <M3Icon name="map" size={19} />
            <span>{dict.nav.minimap}</span>
          </button>

          <button type="button" className="m3-menu-item" onClick={() => closeAndRun(onOpenPropose)}>
            <M3Icon name="add" size={19} />
            <span>{dict.nav.propose}</span>
          </button>

          <button type="button" className="m3-menu-item" onClick={() => closeAndRun(onOpenPassport)}>
            <M3Icon name="badge" size={19} />
            <span>{dict.hud.passport}</span>
          </button>

          {viewMode === '3d' ? (
            <button
              type="button"
              className="m3-menu-item"
              data-active={showHints ? 'true' : undefined}
              onClick={() => closeAndRun(onToggleHints)}
            >
              <M3Icon name="keyboard" size={19} />
              <span>{dict.ui.controlsBtn}</span>
            </button>
          ) : null}

          <button type="button" className="m3-menu-item" onClick={() => closeAndRun(onOpenWelcome)}>
            <M3Icon name="groups" size={19} />
            <span>{dict.ui.welcomeScreenBtn}</span>
          </button>

          <hr className="m3-menu-sep" />
          <p role="presentation" className="m3-label-medium opacity-65 px-3 pt-0.5 pb-0.5 m-0">{dict.ui.hallsTitle}</p>

          <button
            type="button"
            className="m3-menu-item"
            data-active={activeHallId === 'rotunda' ? 'true' : undefined}
            onClick={() => closeAndRun(() => onTeleport(0, 7.2, Math.PI))}
          >
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: 'var(--md-sys-color-primary)' }} aria-hidden="true" />
            <span>{dict.hud.rotundaName}</span>
          </button>

          {HALLS.map((hall) => (
            <button
              key={hall.id}
              type="button"
              className="m3-menu-item"
              data-active={activeHallId === hall.id ? 'true' : undefined}
              onClick={() => closeAndRun(() => onTeleport(hall.spawnPosition[0], hall.spawnPosition[1], hall.spawnYaw))}
            >
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: hall.color }} aria-hidden="true" />
              <span className="truncate">{hall.title[locale]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
