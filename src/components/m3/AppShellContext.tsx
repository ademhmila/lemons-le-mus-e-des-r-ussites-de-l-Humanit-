'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

interface AppShellState {
  /** Desktop/tablet navigation rail hidden by the visitor (persisted). */
  railCollapsed: boolean;
  setRailCollapsed: (v: boolean) => void;
  settingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
  /** Bumped whenever someone asks to re-open the Solo / Group welcome screen. */
  welcomeRequest: number;
  requestWelcome: () => void;
}

const AppShellContext = createContext<AppShellState | null>(null);
const RAIL_KEY = 'chronos2046_rail_collapsed';

export function AppShellProvider({ children }: { children: React.ReactNode }) {
  const [railCollapsed, setRailCollapsedState] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [welcomeRequest, setWelcomeRequest] = useState(0);

  useEffect(() => {
    try {
      if (localStorage.getItem(RAIL_KEY) === '1') setRailCollapsedState(true);
    } catch {
      // Storage unavailable (private mode): keep default.
    }
  }, []);

  // Drive layout CSS (--rail-w, menu FAB visibility) from a single root attribute.
  useEffect(() => {
    const root = document.documentElement;
    if (railCollapsed) root.dataset.rail = 'collapsed';
    else delete root.dataset.rail;
  }, [railCollapsed]);

  const setRailCollapsed = useCallback((v: boolean) => {
    setRailCollapsedState(v);
    try {
      localStorage.setItem(RAIL_KEY, v ? '1' : '0');
    } catch {
      // Ignore
    }
  }, []);

  const value = useMemo<AppShellState>(
    () => ({
      railCollapsed,
      setRailCollapsed,
      settingsOpen,
      openSettings: () => setSettingsOpen(true),
      closeSettings: () => setSettingsOpen(false),
      welcomeRequest,
      requestWelcome: () => setWelcomeRequest((n) => n + 1),
    }),
    [railCollapsed, setRailCollapsed, settingsOpen, welcomeRequest],
  );

  return <AppShellContext.Provider value={value}>{children}</AppShellContext.Provider>;
}

export function useAppShell(): AppShellState {
  const ctx = useContext(AppShellContext);
  if (!ctx) throw new Error('useAppShell must be used inside <AppShellProvider>');
  return ctx;
}
