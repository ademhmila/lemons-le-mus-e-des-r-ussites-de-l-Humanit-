'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import type { ExhibitItem, HallId } from '@/data/types';
import { EXHIBITS, FUTURE_EXHIBITS } from '@/data/exhibits';
import { getHallById } from '@/data/halls';
import type { MuseumEngine } from '@/engine/MuseumEngine';
import type { InteractableTarget } from '@/engine/types';
import { useMuseum } from '@/store/MuseumContext';
import { M3Button } from '@/components/m3/M3Button';
import { LocaleSwitcher } from '@/components/common/LocaleSwitcher';
import { IntroTimeJump } from './IntroTimeJump';
import { MuseumCanvas3D } from './MuseumCanvas3D';
import { TouchControlsHUD } from './TouchControlsHUD';
import { DesktopHintsHUD } from './DesktopHintsHUD';
import { ExhibitInspector } from './ExhibitInspector';
import { GuidedTourBar } from './GuidedTourBar';
import { EphemeralSubmitDialog } from './EphemeralSubmitDialog';
import { MiniMapDialog } from './MiniMapDialog';
import { MuseumGallery2D } from './MuseumGallery2D';

export function MuseumExperience({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const {
    viewMode,
    setViewMode,
    restoredIds,
    ephemeralExhibits,
    motionPaused,
    theme,
    activeHallId,
    setActiveHallId,
    tourActive,
    setTourActive,
    tourIndex,
    setTourIndex,
    addEphemeralExhibit,
    announce,
  } = useMuseum();

  const engineRef = useRef<MuseumEngine | null>(null);
  const [showIntro, setShowIntro] = useState(false);
  const [nearestTarget, setNearestTarget] = useState<InteractableTarget | null>(null);
  const [selectedExhibit, setSelectedExhibit] = useState<ExhibitItem | null>(null);
  const [ephemeralOpen, setEphemeralOpen] = useState(false);
  const [minimapOpen, setMinimapOpen] = useState(false);
  const [playerPos, setPlayerPos] = useState({ x: 0, z: 5.2 });
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const seen = sessionStorage.getItem('chronos2046_intro_seen');
      if (!seen) setShowIntro(true);
    } catch {
      setShowIntro(true);
    }
  }, []);

  const handleDismissIntro = () => {
    setShowIntro(false);
    try {
      sessionStorage.setItem('chronos2046_intro_seen', '1');
    } catch {
      // Ignore
    }
  };

  const tourExhibits = useMemo(() => EXHIBITS, []);

  const handleZoneChange = useCallback(
    (zone: HallId | 'rotunda') => {
      setActiveHallId(zone);
      const zoneTitle =
        zone === 'rotunda'
          ? dict.hud.rotundaName
          : getHallById(zone)?.title[locale] ?? dict.hud.rotundaName;
      announce(`${dict.hud.currentZone}: ${zoneTitle}`);
    },
    [setActiveHallId, dict.hud.rotundaName, dict.hud.currentZone, locale, announce],
  );

  const handleActivateTarget = useCallback(
    (target: InteractableTarget) => {
      if (target.kind === 'portal') {
        router.push(`/${locale}/defis/${target.slug}`);
        return;
      }
      if (target.kind === 'ephemeral-kiosk') {
        setEphemeralOpen(true);
        return;
      }
      const found = [...EXHIBITS, ...ephemeralExhibits].find((e) => e.id === target.id);
      if (found) {
        setSelectedExhibit(found);
        engineRef.current?.focusExhibit(found.position);
      }
    },
    [router, locale, ephemeralExhibits],
  );

  const focusTourStop = useCallback(
    (idx: number) => {
      const item = tourExhibits[idx];
      if (!item || !engineRef.current) return;
      const toCenter = Math.hypot(item.position[0], item.position[2]) || 1;
      const nx = item.position[0] / toCenter;
      const nz = item.position[2] / toCenter;
      // Place explorer slightly toward Rotunda from pedestal
      engineRef.current.teleportTo(
        item.position[0] - nx * 2.4,
        item.position[2] - nz * 2.4,
        Math.atan2(nx, nz),
      );
      engineRef.current.focusExhibit(item.position);
    },
    [tourExhibits],
  );

  const handleToggleTour = useCallback(() => {
    if (tourActive) {
      setTourActive(false);
      engineRef.current?.releaseFocus();
    } else {
      setTourActive(true);
      setTourIndex(0);
      focusTourStop(0);
    }
  }, [tourActive, setTourActive, setTourIndex, focusTourStop]);

  // Global keyboard shortcuts for Guided Tour (G) and MiniMap (M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement;
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT')
      ) {
        return;
      }
      if (document.querySelector('dialog[open]:modal')) return;
      if (e.code === 'KeyG') handleToggleTour();
      if (e.code === 'KeyM') setMinimapOpen((v) => !v);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleTour]);

  const currentZoneName =
    activeHallId === 'rotunda'
      ? dict.hud.rotundaName
      : getHallById(activeHallId)?.title[locale] ?? dict.hud.rotundaName;

  const currentHallColor =
    activeHallId === 'rotunda'
      ? 'var(--md-sys-color-primary)'
      : getHallById(activeHallId)?.color ?? 'var(--md-sys-color-primary)';

  return (
    <div className="relative w-full min-h-[calc(100dvh-74px)] sm:min-h-dvh overflow-hidden">
      {showIntro ? (
        <IntroTimeJump
          dict={dict}
          motionPaused={motionPaused}
          onEnter={handleDismissIntro}
        />
      ) : null}

      {/* Top Floating Material 3 HUD */}
      <header className="pointer-events-none fixed top-3 inset-x-3 sm:ps-[102px] sm:pe-4 z-30 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto m3-surface-glass rounded-full px-4 py-2 flex items-center gap-3">
          <span
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: currentHallColor }}
            aria-hidden="true"
          />
          <div className="leading-tight">
            <p className="m3-label-medium opacity-75 m-0">{dict.brand.name}</p>
            <p className="m3-title-medium m-0">{currentZoneName}</p>
          </div>
          <span
            className="px-2.5 py-0.5 rounded-full m3-label-medium"
            style={{
              backgroundColor: 'var(--md-sys-color-tertiary-container)',
              color: 'var(--md-sys-color-on-tertiary-container)',
            }}
          >
            {restoredIds.length}/{FUTURE_EXHIBITS.length}
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="sm:hidden">
            <LocaleSwitcher currentLocale={locale} />
          </div>

          <M3Button
            variant="elevated"
            icon="map"
            aria-label={dict.nav.minimap}
            onClick={() => setMinimapOpen(true)}
            className="!min-h-[42px] !px-3.5"
          >
            <span className="hidden md:inline">{dict.nav.minimap}</span>
          </M3Button>

          <M3Button
            variant="elevated"
            icon="add"
            aria-label={dict.nav.propose}
            onClick={() => setEphemeralOpen(true)}
            className="!min-h-[42px] !px-3.5"
          >
            <span className="hidden md:inline">{dict.nav.propose}</span>
          </M3Button>

          {viewMode === '3d' ? (
            <M3Button
              variant={tourActive ? 'tertiary' : 'tonal'}
              icon={tourActive ? 'pause' : 'play'}
              onClick={handleToggleTour}
              className="hidden lg:inline-flex !min-h-[42px] !px-4"
            >
              {tourActive ? dict.hud.stopTour : dict.hud.guidedTour}
            </M3Button>
          ) : null}

          <M3Button
            variant="filled"
            icon={viewMode === '3d' ? 'grid' : 'cube'}
            onClick={() => {
              const nextMode = viewMode === '3d' ? '2d' : '3d';
              setNearestTarget(null);
              if (nextMode === '3d') {
                setActiveHallId('rotunda');
                setPlayerPos({ x: 0, z: 5.2 });
              }
              setViewMode(nextMode);
            }}
            aria-label={viewMode === '3d' ? dict.hud.switchModeTo2d : dict.hud.switchModeTo3d}
            className="!min-h-[42px] !px-3.5"
          >
            {viewMode === '3d' ? dict.hud.mode2d : dict.hud.mode3d}
          </M3Button>
        </div>
      </header>

      {/* Main Content: 3D Museum or Accessible 2D Gallery */}
      {viewMode === '3d' ? (
        <div className="w-full h-[calc(100dvh-74px)] sm:h-dvh">
          <MuseumCanvas3D
            locale={locale}
            onEngineReady={(eng) => {
              engineRef.current = eng;
            }}
            onZoneChange={handleZoneChange}
            onNearestTargetChange={setNearestTarget}
            onActivateTarget={handleActivateTarget}
            onPlayerMove={(x, z) => setPlayerPos({ x, z })}
          />

          <TouchControlsHUD
            dict={dict}
            nearestTarget={nearestTarget}
            tourActive={tourActive}
            onMoveVector={(x, z) => engineRef.current?.setTouchMove(x, z)}
            onSprintChange={(s) => engineRef.current?.setTouchSprint(s)}
            onInteract={() => engineRef.current?.triggerInteract()}
            onToggleTour={handleToggleTour}
            onResetCamera={() => engineRef.current?.resetCamera()}
          />

          <DesktopHintsHUD
            dict={dict}
            nearestTarget={nearestTarget}
            onInteract={() => engineRef.current?.triggerInteract()}
          />
        </div>
      ) : (
        <MuseumGallery2D
          locale={locale}
          dict={dict}
          onSelectExhibit={(item) => setSelectedExhibit(item)}
          onOpenPropose={() => setEphemeralOpen(true)}
        />
      )}

      {/* Guided Tour Floating Card */}
      {tourActive && viewMode === '3d' ? (
        <GuidedTourBar
          exhibits={tourExhibits}
          tourIndex={tourIndex}
          locale={locale}
          dict={dict}
          onPrev={() => {
            const prev = (tourIndex - 1 + tourExhibits.length) % tourExhibits.length;
            setTourIndex(prev);
            focusTourStop(prev);
          }}
          onNext={() => {
            const next = (tourIndex + 1) % tourExhibits.length;
            setTourIndex(next);
            focusTourStop(next);
          }}
          onInspectCurrent={() => {
            const cur = tourExhibits[tourIndex];
            if (cur) setSelectedExhibit(cur);
          }}
          onClose={() => {
            setTourActive(false);
            engineRef.current?.releaseFocus();
          }}
        />
      ) : null}

      {/* Toast confirmation */}
      {toastMsg ? (
        <div
          role="status"
          className="fixed bottom-24 sm:bottom-6 start-1/2 -translate-x-1/2 z-50 m3-surface-glass px-5 py-3 rounded-full m3-label-large"
          style={{
            backgroundColor: 'var(--md-sys-color-secondary-container)',
            color: 'var(--md-sys-color-on-secondary-container)',
          }}
        >
          {toastMsg}
        </div>
      ) : null}

      {/* Exhibit Detail & Memory Restoration Sheet */}
      <ExhibitInspector
        exhibit={selectedExhibit}
        locale={locale}
        dict={dict}
        onClose={() => {
          setSelectedExhibit(null);
          engineRef.current?.releaseFocus();
        }}
        onRestored={(id) => {
          engineRef.current?.triggerMemoryRestoreFX(id);
        }}
        onTeleport={(ex) => {
          setSelectedExhibit(null);
          setViewMode('3d');
          const dist = Math.hypot(ex.position[0], ex.position[2]) || 1;
          const nx = ex.position[0] / dist;
          const nz = ex.position[2] / dist;
          engineRef.current?.teleportTo(
            ex.position[0] - nx * 2.5,
            ex.position[2] - nz * 2.5,
            Math.atan2(nx, nz),
          );
        }}
      />

      {/* Ephemeral Exhibition Submission Dialog */}
      <EphemeralSubmitDialog
        open={ephemeralOpen}
        locale={locale}
        dict={dict}
        onClose={() => setEphemeralOpen(false)}
        onCreate={(item) => {
          addEphemeralExhibit(item);
          engineRef.current?.spawnEphemeralExhibit(item, locale, theme);
          setToastMsg(dict.ephemeral.createdToast);
          announce(dict.ephemeral.createdToast);
          window.setTimeout(() => setToastMsg(null), 3500);
        }}
      />

      {/* Interactive Floor Plan Dialog */}
      <MiniMapDialog
        open={minimapOpen}
        locale={locale}
        dict={dict}
        playerPos={playerPos}
        onClose={() => setMinimapOpen(false)}
        onTeleport={(x, z, yaw) => {
          setViewMode('3d');
          engineRef.current?.teleportTo(x, z, yaw);
        }}
        onOpenPortal={(slug) => router.push(`/${locale}/defis/${slug}`)}
      />
    </div>
  );
}
