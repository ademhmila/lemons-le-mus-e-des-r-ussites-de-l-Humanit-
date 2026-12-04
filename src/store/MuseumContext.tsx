'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ExhibitItem, HallId } from '@/data/types';
import type { DoorControlMode } from '@/engine/types';

export type ViewMode = '3d' | '2d';
export type ThemeMode = 'dark' | 'light';
export type QualityTier = 'high' | 'balanced' | 'eco';
export type FontScale = 1 | 1.15 | 1.3;

interface MuseumState {
  restoredIds: string[];
  ephemeralExhibits: ExhibitItem[];
  viewMode: ViewMode;
  theme: ThemeMode;
  highContrast: boolean;
  fontScale: FontScale;
  dyslexiaMode: boolean;
  motionPaused: boolean;
  quality: QualityTier;
  doorMode: DoorControlMode;
  dpadMode: boolean;
  swapTouchControls: boolean;
  activeHallId: HallId | 'rotunda';
  tourActive: boolean;
  tourIndex: number;
  timeWarpYear: number;
  storyArcadePlayed: boolean;
  storyOracleVisited: boolean;
  storyLoungeSeated: boolean;
  announcement: string;
}

interface MuseumContextValue extends MuseumState {
  restoreMemory: (id: string) => void;
  addEphemeralExhibit: (item: ExhibitItem) => void;
  markStoryMilestone: (key: 'arcade' | 'oracle' | 'lounge') => void;
  setViewMode: (mode: ViewMode) => void;
  setTheme: (theme: ThemeMode) => void;
  setHighContrast: (v: boolean) => void;
  setFontScale: (scale: FontScale) => void;
  setDyslexiaMode: (v: boolean) => void;
  setMotionPaused: (v: boolean) => void;
  setQuality: (q: QualityTier) => void;
  setDoorMode: (m: DoorControlMode) => void;
  setDpadMode: (v: boolean) => void;
  setSwapTouchControls: (v: boolean) => void;
  setActiveHallId: (id: HallId | 'rotunda') => void;
  setTourActive: (v: boolean) => void;
  setTourIndex: (idx: number) => void;
  setTimeWarpYear: (year: number) => void;
  announce: (msg: string) => void;
}

const STORAGE_KEY = 'chronos2046_state_v1';

const DEFAULT_STATE: MuseumState = {
  restoredIds: [],
  ephemeralExhibits: [],
  viewMode: '3d',
  theme: 'dark',
  highContrast: false,
  fontScale: 1,
  dyslexiaMode: false,
  motionPaused: false,
  quality: 'balanced',
  doorMode: 'auto',
  dpadMode: false,
  swapTouchControls: false,
  activeHallId: 'rotunda',
  tourActive: false,
  tourIndex: 0,
  timeWarpYear: 2046,
  storyArcadePlayed: false,
  storyOracleVisited: false,
  storyLoungeSeated: false,
  announcement: '',
};

const MuseumContext = createContext<MuseumContextValue | null>(null);

export function MuseumProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<MuseumState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate persisted preferences & restored memories
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const isCompact =
        typeof window !== 'undefined' &&
        window.matchMedia('(max-width: 768px)').matches;
      const devMem =
        typeof navigator !== 'undefined' && 'deviceMemory' in navigator
          ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8)
          : 8;
      const cores =
        typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8;
      const isLowSpec = isCompact || devMem <= 4 || cores <= 4;

      if (raw) {
        const parsed = JSON.parse(raw) as Partial<MuseumState>;
        setState((prev) => ({
          ...prev,
          restoredIds: Array.isArray(parsed.restoredIds) ? parsed.restoredIds : prev.restoredIds,
          ephemeralExhibits: Array.isArray(parsed.ephemeralExhibits)
            ? parsed.ephemeralExhibits.filter(
                (item): item is ExhibitItem =>
                  Boolean(item && typeof item === 'object' && typeof item.id === 'string' && Array.isArray(item.position)),
              )
            : prev.ephemeralExhibits,
          viewMode: parsed.viewMode === '2d' ? '2d' : '3d',
          theme: parsed.theme === 'light' ? 'light' : 'dark',
          highContrast: Boolean(parsed.highContrast),
          fontScale:
            parsed.fontScale === 1.15 || parsed.fontScale === 1.3 ? parsed.fontScale : 1,
          dyslexiaMode: Boolean(parsed.dyslexiaMode),
          motionPaused:
            typeof parsed.motionPaused === 'boolean' ? parsed.motionPaused : prefersReduced,
          quality:
            parsed.quality === 'high' || parsed.quality === 'eco'
              ? parsed.quality
              : isLowSpec
                ? 'eco'
                : 'balanced',
          doorMode: parsed.doorMode === 'button' ? 'button' : 'auto',
          dpadMode: Boolean(parsed.dpadMode),
          swapTouchControls: Boolean(parsed.swapTouchControls),
          storyArcadePlayed: Boolean(parsed.storyArcadePlayed),
          storyOracleVisited: Boolean(parsed.storyOracleVisited),
          storyLoungeSeated: Boolean(parsed.storyLoungeSeated),
        }));
      } else {
        setState((prev) => ({
          ...prev,
          motionPaused: prefersReduced,
          quality: isLowSpec ? 'eco' : 'balanced',
        }));
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  // Sync HTML attributes for M3 theming, contrast, font-scale, dyslexia, motion
  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    root.setAttribute('data-theme', state.theme);
    root.setAttribute('data-contrast', state.highContrast ? 'high' : 'standard');
    root.setAttribute('data-font-scale', String(state.fontScale));
    root.setAttribute('data-dyslexia', state.dyslexiaMode ? 'true' : 'false');
    root.setAttribute('data-motion', state.motionPaused ? 'paused' : 'running');

    try {
      const toSave = {
        restoredIds: state.restoredIds,
        ephemeralExhibits: state.ephemeralExhibits,
        viewMode: state.viewMode,
        theme: state.theme,
        highContrast: state.highContrast,
        fontScale: state.fontScale,
        dyslexiaMode: state.dyslexiaMode,
        motionPaused: state.motionPaused,
        quality: state.quality,
        doorMode: state.doorMode,
        dpadMode: state.dpadMode,
        swapTouchControls: state.swapTouchControls,
        storyArcadePlayed: state.storyArcadePlayed,
        storyOracleVisited: state.storyOracleVisited,
        storyLoungeSeated: state.storyLoungeSeated,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    hydrated,
    state.restoredIds,
    state.ephemeralExhibits,
    state.viewMode,
    state.theme,
    state.highContrast,
    state.fontScale,
    state.dyslexiaMode,
    state.motionPaused,
    state.quality,
    state.doorMode,
    state.dpadMode,
    state.swapTouchControls,
    state.storyArcadePlayed,
    state.storyOracleVisited,
    state.storyLoungeSeated,
  ]);

  const restoreMemory = useCallback((id: string) => {
    setState((prev) =>
      prev.restoredIds.includes(id)
        ? prev
        : { ...prev, restoredIds: [...prev.restoredIds, id] },
    );
  }, []);

  const addEphemeralExhibit = useCallback((item: ExhibitItem) => {
    setState((prev) => ({
      ...prev,
      ephemeralExhibits: [item, ...prev.ephemeralExhibits],
    }));
  }, []);

  const markStoryMilestone = useCallback((key: 'arcade' | 'oracle' | 'lounge') => {
    setState((prev) => {
      if (key === 'arcade' && !prev.storyArcadePlayed) return { ...prev, storyArcadePlayed: true };
      if (key === 'oracle' && !prev.storyOracleVisited) return { ...prev, storyOracleVisited: true };
      if (key === 'lounge' && !prev.storyLoungeSeated) return { ...prev, storyLoungeSeated: true };
      return prev;
    });
  }, []);

  const announce = useCallback((msg: string) => {
    setState((prev) => ({ ...prev, announcement: msg }));
  }, []);

  const value: MuseumContextValue = {
    ...state,
    restoreMemory,
    addEphemeralExhibit,
    markStoryMilestone,
    setViewMode: (viewMode) => setState((p) => ({ ...p, viewMode })),
    setTheme: (theme) => setState((p) => ({ ...p, theme })),
    setHighContrast: (highContrast) => setState((p) => ({ ...p, highContrast })),
    setFontScale: (fontScale) => setState((p) => ({ ...p, fontScale })),
    setDyslexiaMode: (dyslexiaMode) => setState((p) => ({ ...p, dyslexiaMode })),
    setMotionPaused: (motionPaused) => setState((p) => ({ ...p, motionPaused })),
    setQuality: (quality) => setState((p) => ({ ...p, quality })),
    setDoorMode: (doorMode) => setState((p) => ({ ...p, doorMode })),
    setDpadMode: (dpadMode) => setState((p) => ({ ...p, dpadMode })),
    setSwapTouchControls: (swapTouchControls) => setState((p) => ({ ...p, swapTouchControls })),
    setActiveHallId: (activeHallId) => setState((p) => ({ ...p, activeHallId })),
    setTourActive: (tourActive) => setState((p) => ({ ...p, tourActive })),
    setTourIndex: (tourIndex) => setState((p) => ({ ...p, tourIndex })),
    setTimeWarpYear: (timeWarpYear) =>
      setState((p) => ({ ...p, timeWarpYear: Math.max(2006, Math.min(2046, timeWarpYear)) })),
    announce,
  };

  return <MuseumContext.Provider value={value}>{children}</MuseumContext.Provider>;
}

export function useMuseum() {
  const ctx = useContext(MuseumContext);
  if (!ctx) {
    throw new Error('useMuseum must be used within MuseumProvider');
  }
  return ctx;
}
