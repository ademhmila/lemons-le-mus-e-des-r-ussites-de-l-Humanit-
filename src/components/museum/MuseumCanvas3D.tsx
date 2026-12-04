'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { Locale } from '@/i18n/config';
import { MuseumEngine } from '@/engine/MuseumEngine';
import type { InteractableTarget } from '@/engine/types';
import type { CharacterArchetype, SquadPlayerState } from '@/multiplayer/types';
import { useMuseum } from '@/store/MuseumContext';
import type { HallId } from '@/data/types';
import { M3Button } from '@/components/m3/M3Button';

interface MuseumCanvas3DProps {
  locale: Locale;
  initialX?: number;
  localArchetype?: CharacterArchetype;
  localSuitColor?: string;
  remotePlayers?: SquadPlayerState[];
  onEngineReady: (engine: MuseumEngine | null) => void;
  onZoneChange: (zone: HallId | 'rotunda') => void;
  onNearestTargetChange: (target: InteractableTarget | null) => void;
  onActivateTarget: (target: InteractableTarget) => void;
  onDoorAction?: (hallId: HallId) => void;
  onPlayerMove?: (
    x: number,
    z: number,
    yaw: number,
    y?: number,
    sprinting?: boolean,
    seated?: boolean,
  ) => void;
}

export function MuseumCanvas3D({
  locale,
  initialX = 0,
  localArchetype,
  localSuitColor,
  remotePlayers,
  onEngineReady,
  onZoneChange,
  onNearestTargetChange,
  onActivateTarget,
  onDoorAction,
  onPlayerMove,
}: MuseumCanvas3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<MuseumEngine | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const {
    theme,
    quality,
    motionPaused,
    doorMode,
    timeWarpYear,
    restoredIds,
    ephemeralExhibits,
    setViewMode,
  } = useMuseum();

  // Keep latest callbacks in refs so Three.js engine never re-mounts on UI state changes
  const cbRef = useRef({
    onZoneChange,
    onNearestTargetChange,
    onActivateTarget,
    onDoorAction,
    onPlayerMove,
  });
  cbRef.current = {
    onZoneChange,
    onNearestTargetChange,
    onActivateTarget,
    onDoorAction,
    onPlayerMove,
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = '';
    setWebglError(null);

    let engine: MuseumEngine | null = null;
    try {
      engine = new MuseumEngine(container, {
        locale,
        theme,
        quality,
        motionPaused,
        doorMode,
        timeWarpYear,
        initialX,
        localArchetype,
        localSuitColor,
        restoredIds,
        ephemeralExhibits,
        callbacks: {
          onZoneChange: (z) => cbRef.current.onZoneChange(z),
          onNearestTargetChange: (t) => cbRef.current.onNearestTargetChange(t),
          onActivateTarget: (t) => cbRef.current.onActivateTarget(t),
          onDoorAction: (hallId) => cbRef.current.onDoorAction?.(hallId),
          onPlayerMove: (x, z, yaw, y, sprinting, seated) =>
            cbRef.current.onPlayerMove?.(x, z, yaw, y, sprinting, seated),
        },
      });
      engineRef.current = engine;
      if (localSuitColor) {
        engine.setLocalSuitColor(localSuitColor);
      }
      if (remotePlayers && remotePlayers.length > 0) {
        engine.syncRemotePlayers(remotePlayers);
      }
      onEngineReady(engine);
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'WebGL unavailable');
      onEngineReady(null);
    }

    return () => {
      onEngineReady(null);
      engine?.dispose();
      engineRef.current = null;
    };
    // Mount once per 3D view session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.updateLocaleAndTheme(locale, theme);
  }, [locale, theme]);

  useEffect(() => {
    engineRef.current?.setMotionPaused(motionPaused);
  }, [motionPaused]);

  useEffect(() => {
    engineRef.current?.applyQuality(quality);
  }, [quality]);

  useEffect(() => {
    engineRef.current?.setDoorMode(doorMode);
  }, [doorMode]);

  useEffect(() => {
    engineRef.current?.setTimeWarpYear(timeWarpYear);
  }, [timeWarpYear]);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    for (const id of restoredIds) {
      eng.triggerMemoryRestoreFX(id, restoredIds.length);
    }
  }, [restoredIds]);

  useEffect(() => {
    if (localSuitColor) {
      engineRef.current?.setLocalSuitColor(localSuitColor);
    }
  }, [localSuitColor]);

  useEffect(() => {
    if (localArchetype) {
      engineRef.current?.setLocalArchetype(localArchetype);
    }
  }, [localArchetype]);

  useEffect(() => {
    if (remotePlayers) {
      engineRef.current?.syncRemotePlayers(remotePlayers);
    }
  }, [remotePlayers]);

  if (webglError) {
    const fallbackText =
      locale === 'ar'
        ? {
            title: 'تعذّر تشغيل العرض ثلاثي الأبعاد WebGL على هذا الجهاز',
            btn: 'التبديل إلى المعرض الثنائي المتاح 2D',
          }
        : locale === 'en'
          ? {
              title: 'WebGL 3D rendering is unavailable on this device',
              btn: 'Switch to Accessible 2D Gallery',
            }
          : {
              title: 'Le rendu 3D WebGL n’est pas disponible sur cet appareil',
              btn: 'Passer en Galerie 2D accessible',
            };

    return (
      <div className="w-full h-full flex items-center justify-center p-6">
        <div className="m3-surface-card p-6 max-w-md text-center flex flex-col items-center gap-4">
          <p className="m3-title-medium m-0">{fallbackText.title}</p>
          <p className="m3-body-medium opacity-75 m-0">{webglError}</p>
          <M3Button variant="filled" icon="grid" onClick={() => setViewMode('2d')}>
            {fallbackText.btn}
          </M3Button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-[420px] select-none"
      aria-label="3D Interactive Museum Canvas"
    />
  );
}
