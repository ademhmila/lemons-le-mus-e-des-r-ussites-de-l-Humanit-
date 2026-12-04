'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import type { ExhibitItem, HallId } from '@/data/types';
import { EXHIBITS, FUTURE_EXHIBITS } from '@/data/exhibits';
import { resolveExhibitByAnyId, resolveExhibitTour } from '@/data/mcpBridge';
import { getHallById } from '@/data/halls';
import { useArcadeSlots } from '@/arcade/useArcadeSlots';
import type { MuseumEngine } from '@/engine/MuseumEngine';
import type { InteractableTarget } from '@/engine/types';
import { createInitialLifeSimState, type LifeSimState } from '@/engine/AgenticLifeSimulator';
import { soundEngine } from '@/engine/SoundEngine';
import { useMuseum } from '@/store/MuseumContext';
import { useSquad } from '@/multiplayer/SquadContext';
import type { SquadPlayerState } from '@/multiplayer/types';
import { M3Button } from '@/components/m3/M3Button';
import { useAppShell } from '@/components/m3/AppShellContext';
import { SquadHUDButton, SquadLiveRosterStrip, SquadTacticalOverlay, formatPingMessage } from '@/components/multiplayer/SquadHUD';
import { SquadHubDialog } from '@/components/multiplayer/SquadHubDialog';
import { AtariArcadeModal } from '@/components/arcade/AtariArcadeModal';
import { WelcomeOverlay } from './WelcomeOverlay';
import { MuseumActionsMenu } from './MuseumActionsMenu';
import { MuseumCanvas3D } from './MuseumCanvas3D';
import { TouchControlsHUD } from './TouchControlsHUD';
import { DesktopHintsHUD } from './DesktopHintsHUD';
import { ExhibitInspector } from './ExhibitInspector';
import { GuidedTourBar } from './GuidedTourBar';
import { EphemeralSubmitDialog } from './EphemeralSubmitDialog';
import { MiniMapDialog } from './MiniMapDialog';
import { MuseumGallery2D } from './MuseumGallery2D';
import { AgenticCommandCenter } from './AgenticCommandCenter';
import { OracleDialog } from './OracleDialog';
import { PassportDialog } from './PassportDialog';
import { StoryQuestHUD } from './StoryQuestHUD';

export function MuseumExperience({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const {
    viewMode,
    setViewMode,
    restoredIds,
    ephemeralExhibits,
    motionPaused,
    activeHallId,
    setActiveHallId,
    tourActive,
    setTourActive,
    tourIndex,
    setTourIndex,
    storyArcadePlayed,
    storyOracleVisited,
    storyLoungeSeated,
    addEphemeralExhibit,
    markStoryMilestone,
    announce,
  } = useMuseum();

  const {
    localPlayer,
    roomCode,
    peers,
    activePing,
    lastRemoteEmote,
    defiScores,
    updateLocalPose,
    sendEmote,
    broadcastMemoryRestored,
    broadcastEphemeralCreated,
  } = useSquad();

  const { slots: arcadeSlots, setSlots: setArcadeSlots } = useArcadeSlots();
  const [activeArcadeSlug, setActiveArcadeSlug] = useState<string | null>(null);

  const isSquadMode = peers.length > 0;
  const squadCount = isSquadMode ? Math.min(8, 1 + peers.length) : 1;
  const localSeatIndex = useMemo(() => {
    if (!isSquadMode) return 0;
    const ids = [localPlayer.id, ...peers.map((p) => p.id)].sort();
    const idx = ids.indexOf(localPlayer.id);
    return idx >= 0 ? idx : 0;
  }, [isSquadMode, localPlayer.id, peers]);

  const storyArcadeDone = storyArcadePlayed || Object.keys(defiScores).length > 0;
  const storyOracleDone = storyOracleVisited || ephemeralExhibits.length > 0;
  const storyCompleteRef = useRef(false);

  const engineRef = useRef<MuseumEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pending3DActionRef = useRef<((eng: MuseumEngine) => void) | null>(null);
  const urlBootHandledRef = useRef(false);
  const spawnedEphemeralIdsRef = useRef<Set<string>>(new Set(ephemeralExhibits.map((e) => e.id)));
  const { openSettings, welcomeRequest } = useAppShell();
  const [showWelcome, setShowWelcome] = useState(false);
  const [initialRoomCode, setInitialRoomCode] = useState<string | null>(null);
  const [nearestTarget, setNearestTarget] = useState<InteractableTarget | null>(null);
  const [selectedExhibit, setSelectedExhibit] = useState<ExhibitItem | null>(null);
  const [ephemeralOpen, setEphemeralOpen] = useState(false);
  const [minimapOpen, setMinimapOpen] = useState(false);
  const [squadOpen, setSquadOpen] = useState(false);
  const [oracleOpen, setOracleOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [simState, setSimState] = useState<LifeSimState>(() => createInitialLifeSimState());
  const [playerPos, setPlayerPos] = useState({ x: localPlayer.x, z: 7.2 });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [customTourExhibits, setCustomTourExhibits] = useState<ExhibitItem[] | null>(null);

  // Clear activeDefi flag immediately when entering/returning to the Museum
  useEffect(() => {
    updateLocalPose({ activeDefi: null, viewMode });
  }, [updateLocalPose, viewMode]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback(
    (msg: string) => {
      setToastMsg(msg);
      announce(msg);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        toastTimerRef.current = null;
        setToastMsg(null);
      }, 3600);
    },
    [announce],
  );

  const runOrDeferIn3D = useCallback(
    (action: (eng: MuseumEngine) => void) => {
      if (viewMode === '3d' && engineRef.current) {
        action(engineRef.current);
        return;
      }
      pending3DActionRef.current = action;
      setViewMode('3d');
    },
    [viewMode, setViewMode],
  );

  const handleWarpToPeer = useCallback(
    (peer: SquadPlayerState) => {
      if (peer.activeDefi) {
        setActiveArcadeSlug(peer.activeDefi);
        return;
      }
      runOrDeferIn3D((eng) => {
        eng.teleportTo(
          peer.x - Math.sin(peer.yaw) * 1.35,
          peer.z - Math.cos(peer.yaw) * 1.35,
          peer.yaw,
        );
      });
    },
    [runOrDeferIn3D],
  );

  const launchMcpTour = useCallback(
    (rawIds: string[]) => {
      const resolved = resolveExhibitTour(rawIds, ephemeralExhibits);
      if (resolved.length === 0) return false;
      const first = resolved[0];
      setShowWelcome(false);
      setActiveArcadeSlug(null);
      setSelectedExhibit(null);
      setCustomTourExhibits(resolved);
      setTourActive(true);
      setTourIndex(0);
      runOrDeferIn3D((eng) => {
        eng.teleportToExhibit(first.id, first.position);
        eng.focusExhibitById(first.id, first.position);
      });
      showToast(`${dict.tour.guideName} • ${resolved.length}`);
      return true;
    },
    [ephemeralExhibits, setTourActive, setTourIndex, runOrDeferIn3D, showToast, dict.tour.guideName],
  );

  const launchMcpExhibit = useCallback(
    (rawId: string) => {
      const found = resolveExhibitByAnyId(rawId, ephemeralExhibits);
      if (!found) return false;
      setShowWelcome(false);
      setActiveArcadeSlug(null);
      setSelectedExhibit(found);
      runOrDeferIn3D((eng) => {
        eng.teleportToExhibit(found.id, found.position);
        eng.focusExhibitById(found.id, found.position);
      });
      return true;
    },
    [ephemeralExhibits, runOrDeferIn3D],
  );

  useEffect(() => {
    if (urlBootHandledRef.current) return;
    urlBootHandledRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const paramRoom = params.get('room');
    if (paramRoom) setInitialRoomCode(paramRoom.trim().toUpperCase().slice(0, 16));

    const paramTour = params.get('tour');
    const paramExhibit = params.get('exhibit');
    const paramArcade = params.get('arcade');

    if (paramTour) {
      const ids = paramTour.split(',').map((s) => s.trim()).filter(Boolean);
      if (launchMcpTour(ids)) return;
    }
    if (paramExhibit && launchMcpExhibit(paramExhibit)) {
      return;
    }
    if (paramArcade) {
      const normalized = /^[1-5]$/.test(paramArcade.trim())
        ? `arcade-${paramArcade.trim()}`
        : paramArcade.trim();
      setActiveArcadeSlug(normalized);
      setShowWelcome(false);
      return;
    }

    try {
      const seen = sessionStorage.getItem('chronos2046_intro_seen');
      if (!seen) setShowWelcome(true);
    } catch {
      setShowWelcome(true);
    }
  }, [launchMcpTour, launchMcpExhibit]);

  // Listen to MCP bridge actions sent from Atari #5 (musee-mcp.onrender.com)
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (!ev.data || typeof ev.data !== 'object') return;
      const msg = ev.data as { type?: string; exhibitIds?: unknown; exhibitId?: unknown };
      if (msg.type === 'chronos:open_tour' && Array.isArray(msg.exhibitIds)) {
        const ids = msg.exhibitIds.filter((x): x is string => typeof x === 'string');
        launchMcpTour(ids);
      } else if (msg.type === 'chronos:open_exhibit' && typeof msg.exhibitId === 'string') {
        launchMcpExhibit(msg.exhibitId);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [launchMcpTour, launchMcpExhibit]);

  useEffect(() => {
    if (welcomeRequest > 0) setShowWelcome(true);
  }, [welcomeRequest]);

  const handleDismissWelcome = () => {
    soundEngine.playClick();
    setShowWelcome(false);
    try {
      sessionStorage.setItem('chronos2046_intro_seen', '1');
    } catch {
      // Ignore
    }
  };

  // Sync live Agentic AI telemetry onto the Giant 3D TV screen (locked dark high-contrast 3D canvas)
  useEffect(() => {
    engineRef.current?.updateTVScreen(
      locale,
      'dark',
      simState.activeNews.headline[locale],
      `${simState.credits.toLocaleString()} CR`,
      simState.quantumJob.progress,
    );
  }, [locale, simState]);

  // Sync live Vercel URLs & Squad high scores onto the 5 3D Atari Arcade Cabinets
  useEffect(() => {
    engineRef.current?.updateArcadeCabinets(arcadeSlots, defiScores);
  }, [arcadeSlots, defiScores]);

  // Sync dynamic Solo (1 chair) / Squad (N chairs) seating in the South Hall TV Lounge
  useEffect(() => {
    engineRef.current?.syncLoungeSquad(squadCount, localSeatIndex);
  }, [squadCount, localSeatIndex]);

  // Celebrate Story Completion (4/4) once per session
  useEffect(() => {
    const allDone =
      restoredIds.length >= 2 && storyArcadeDone && storyOracleDone && storyLoungeSeated;
    if (allDone && !storyCompleteRef.current) {
      storyCompleteRef.current = true;
      engineRef.current?.triggerAnniversaryBurst();
      soundEngine.playCelebration();
    }
  }, [restoredIds.length, storyArcadeDone, storyOracleDone, storyLoungeSeated]);

  const tourExhibits = useMemo(
    () => (customTourExhibits && customTourExhibits.length > 0 ? customTourExhibits : EXHIBITS),
    [customTourExhibits],
  );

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
        soundEngine.playTeleport();
        markStoryMilestone('arcade');
        setActiveArcadeSlug(target.slug);
        return;
      }
      if (target.kind === 'ephemeral-kiosk') {
        soundEngine.playClick();
        markStoryMilestone('oracle');
        setEphemeralOpen(true);
        return;
      }
      if (target.kind === 'monolith-oracle') {
        soundEngine.playClick();
        markStoryMilestone('oracle');
        setOracleOpen(true);
        return;
      }
      if (target.kind === 'command-chair') {
        markStoryMilestone('lounge');
        engineRef.current?.sitInCommandChair();
        setCommandOpen(true);
        return;
      }
      if (target.kind === 'door') {
        return;
      }
      const found = [...EXHIBITS, ...ephemeralExhibits].find((e) => e.id === target.id);
      if (found) {
        soundEngine.playClick();
        setSelectedExhibit(found);
        engineRef.current?.focusExhibitById(found.id, found.position);
      }
    },
    [ephemeralExhibits, markStoryMilestone],
  );

  const handleGoToMemories = useCallback(() => {
    const nextExhibit =
      FUTURE_EXHIBITS.find((e) => !restoredIds.includes(e.id)) ?? FUTURE_EXHIBITS[0];
    if (nextExhibit) {
      runOrDeferIn3D((eng) => {
        eng.teleportToExhibit(nextExhibit.id, nextExhibit.position);
        eng.focusExhibitById(nextExhibit.id, nextExhibit.position);
      });
    }
  }, [restoredIds, runOrDeferIn3D]);

  const handleGoToAtari = useCallback(() => {
    markStoryMilestone('arcade');
    setActiveArcadeSlug('arcade-1');
  }, [markStoryMilestone]);

  const handleGoToOracle = useCallback(() => {
    markStoryMilestone('oracle');
    runOrDeferIn3D((eng) => eng.teleportTo(0, 3.8, Math.PI));
    setOracleOpen(true);
  }, [markStoryMilestone, runOrDeferIn3D]);

  const handleGoToLounge = useCallback(() => {
    runOrDeferIn3D((eng) => eng.teleportTo(0, 38.8, 0));
  }, [runOrDeferIn3D]);

  const focusTourStop = useCallback(
    (idx: number) => {
      const item = tourExhibits[idx];
      if (!item) return;
      runOrDeferIn3D((eng) => {
        eng.teleportToExhibit(item.id, item.position);
        eng.focusExhibitById(item.id, item.position);
      });
    },
    [tourExhibits, runOrDeferIn3D],
  );

  const handleToggleTour = useCallback(() => {
    if (tourActive) {
      setTourActive(false);
      setCustomTourExhibits(null);
      engineRef.current?.releaseFocus();
    } else {
      setCustomTourExhibits(null);
      setTourActive(true);
      setTourIndex(0);
      const first = EXHIBITS[0];
      if (first) {
        runOrDeferIn3D((eng) => {
          eng.teleportToExhibit(first.id, first.position);
          eng.focusExhibitById(first.id, first.position);
        });
      }
    }
  }, [tourActive, setTourActive, setTourIndex, runOrDeferIn3D]);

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

  const handleSpawnCustomExhibit = (item: ExhibitItem) => {
    spawnedEphemeralIdsRef.current.add(item.id);
    addEphemeralExhibit(item);
    engineRef.current?.spawnEphemeralExhibit(item, locale, 'dark');
    broadcastEphemeralCreated(item);
    soundEngine.playRestoreChord();
    showToast(dict.ephemeral.createdToast);
    runOrDeferIn3D((eng) => {
      eng.teleportToExhibit(item.id, item.position);
      eng.focusExhibitById(item.id, item.position);
    });
  };

  // Render remote ephemeral exhibits spawned by squad teammates in 3D
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    for (const item of ephemeralExhibits) {
      if (!spawnedEphemeralIdsRef.current.has(item.id)) {
        spawnedEphemeralIdsRef.current.add(item.id);
        eng.spawnEphemeralExhibit(item, locale, 'dark');
      }
    }
  }, [ephemeralExhibits, locale]);

  // Spawn 3D Tactical Beacon on incoming ping & wave on remote emote
  useEffect(() => {
    if (!activePing) return;
    const msg = `${activePing.senderName}: ${formatPingMessage(activePing, locale, dict)}`;
    engineRef.current?.spawnTacticalPing3D(activePing.x, activePing.z, msg, activePing.senderColor);
  }, [activePing, locale, dict]);

  useEffect(() => {
    if (!lastRemoteEmote) return;
    engineRef.current?.triggerRemoteEmote(lastRemoteEmote.playerId, lastRemoteEmote.emote);
  }, [lastRemoteEmote]);

  return (
    <div
      className={
        viewMode === '2d'
          ? 'relative w-full h-dvh overflow-y-auto overflow-x-hidden overscroll-contain'
          : 'relative w-full h-dvh overflow-hidden overscroll-none'
      }
    >
      {showWelcome ? (
        <WelcomeOverlay
          locale={locale}
          dict={dict}
          motionPaused={motionPaused}
          initialRoomCode={initialRoomCode ?? roomCode}
          onEnter={handleDismissWelcome}
        />
      ) : null}

      {/* Minimal Material 3 HUD: floats over 3D canvas, sticks cleanly above 2D gallery */}
      <header
        className={
          viewMode === '2d'
            ? 'm3-hud-bar--sticky flex flex-col gap-1.5'
            : 'm3-hud-bar--floating flex flex-col gap-1.5'
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto m3-surface-glass rounded-full px-3.5 py-1.5 flex items-center gap-2.5 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: currentHallColor }}
              aria-hidden="true"
            />
            <span className="m3-title-medium truncate max-w-[38vw] sm:max-w-[260px]">
              {currentZoneName}
            </span>
            <span
              className="px-2 py-0.5 rounded-full m3-label-medium shrink-0"
              style={{
                backgroundColor: 'var(--md-sys-color-tertiary-container)',
                color: 'var(--md-sys-color-on-tertiary-container)',
              }}
            >
              {restoredIds.length}/{FUTURE_EXHIBITS.length}
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <SquadHUDButton dict={dict} onOpenHub={() => setSquadOpen(true)} />

            <M3Button
              variant="filled"
              icon={viewMode === '3d' ? 'grid' : 'cube'}
              onClick={() => {
                const nextMode = viewMode === '3d' ? '2d' : '3d';
                setNearestTarget(null);
                if (nextMode === '3d') {
                  setActiveHallId('rotunda');
                  setPlayerPos({ x: 0, z: 7.2 });
                }
                setViewMode(nextMode);
              }}
              aria-label={viewMode === '3d' ? dict.hud.switchModeTo2d : dict.hud.switchModeTo3d}
              className="!min-h-[42px] !px-3.5"
            >
              {viewMode === '3d' ? dict.hud.mode2d : dict.hud.mode3d}
            </M3Button>

            <M3Button
              variant="elevated"
              icon="settings"
              aria-label={dict.ui.settingsBtn}
              onClick={openSettings}
              className="!min-h-[42px] !min-w-[42px] !p-0"
            />

            <MuseumActionsMenu
              locale={locale}
              dict={dict}
              viewMode={viewMode}
              activeHallId={activeHallId}
              tourActive={tourActive}
              showHints={showHints}
              onToggleTour={handleToggleTour}
              onOpenMinimap={() => setMinimapOpen(true)}
              onOpenPropose={() => setEphemeralOpen(true)}
              onOpenPassport={() => setPassportOpen(true)}
              onOpenWelcome={() => setShowWelcome(true)}
              onToggleHints={() => setShowHints((v) => !v)}
              onTeleport={(x, z, yaw) => runOrDeferIn3D((eng) => eng.teleportTo(x, z, yaw))}
            />
          </div>
        </div>

        <SquadLiveRosterStrip
          locale={locale}
          dict={dict}
          onOpenHub={() => setSquadOpen(true)}
          onWarpToPeer={handleWarpToPeer}
        />

        {!showWelcome ? (
          <StoryQuestHUD
            locale={locale}
            isSquad={isSquadMode}
            squadCount={squadCount}
            restoredCount={restoredIds.length}
            ephemeralCount={ephemeralExhibits.length}
            arcadePlayed={storyArcadeDone}
            oracleVisited={storyOracleDone}
            loungeSeated={storyLoungeSeated}
            onGoToHall={handleGoToMemories}
            onGoToAtari={handleGoToAtari}
            onGoToOracle={handleGoToOracle}
            onGoToLounge={handleGoToLounge}
          />
        ) : null}
      </header>

      {/* Main Content: 3D Museum or Fixed Accessible 2D Gallery */}
      {viewMode === '3d' ? (
        <div className="w-full h-dvh">
          <MuseumCanvas3D
            locale={locale}
            initialX={localPlayer.x}
            localArchetype={localPlayer.archetype}
            localSuitColor={localPlayer.color}
            remotePlayers={peers}
            onEngineReady={(eng) => {
              engineRef.current = eng;
              if (eng) {
                eng.updateTVScreen(
                  locale,
                  'dark',
                  simState.activeNews.headline[locale],
                  `${simState.credits.toLocaleString()} CR`,
                  simState.quantumJob.progress,
                );
                eng.updateArcadeCabinets(arcadeSlots, defiScores);
                eng.syncLoungeSquad(squadCount, localSeatIndex);
                const pending = pending3DActionRef.current;
                if (pending) {
                  pending(eng);
                  requestAnimationFrame(() => {
                    if (engineRef.current === eng && pending3DActionRef.current === pending) {
                      pending3DActionRef.current = null;
                    }
                  });
                }
              }
            }}
            onZoneChange={handleZoneChange}
            onNearestTargetChange={setNearestTarget}
            onActivateTarget={handleActivateTarget}
            onDoorAction={() => sendEmote('door')}
            onPlayerMove={(x, z, yaw, y = 0, sprint = false, seated = false) => {
              setPlayerPos({ x, z });
              updateLocalPose({
                x,
                y,
                z,
                yaw,
                sprint,
                airborne: y > 0.05,
                seated,
                zone: activeHallId,
                viewMode: '3d',
              });
            }}
          />

          <TouchControlsHUD
            dict={dict}
            nearestTarget={nearestTarget}
            tourActive={tourActive}
            onMoveVector={(x, z) => engineRef.current?.setTouchMove(x, z)}
            onSprintChange={(s) => engineRef.current?.setTouchSprint(s)}
            onInteract={() => engineRef.current?.triggerInteract()}
            onJumpWave={() => {
              engineRef.current?.triggerJumpWave();
              sendEmote('wave');
            }}
            onToggleTour={handleToggleTour}
            onResetCamera={() => engineRef.current?.resetCamera()}
          />

          <DesktopHintsHUD
            dict={dict}
            nearestTarget={nearestTarget}
            showControls={showHints}
            onInteract={() => engineRef.current?.triggerInteract()}
          />
        </div>
      ) : (
        <MuseumGallery2D
          locale={locale}
          dict={dict}
          arcadeSlots={arcadeSlots}
          onOpenArcade={(slug) => setActiveArcadeSlug(slug)}
          onSelectExhibit={(item) => setSelectedExhibit(item)}
          onTeleportExhibit={(ex) =>
            runOrDeferIn3D((eng) => eng.teleportToExhibit(ex.id, ex.position))
          }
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
            setCustomTourExhibits(null);
            engineRef.current?.releaseFocus();
          }}
        />
      ) : null}

      {/* Toast confirmation */}
      {toastMsg ? (
        <div
          role="status"
          className="fixed bottom-6 start-1/2 -translate-x-1/2 z-50 m3-surface-glass px-5 py-3 rounded-full m3-label-large"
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
          const nextCount = restoredIds.includes(id)
            ? restoredIds.length
            : restoredIds.length + 1;
          engineRef.current?.triggerMemoryRestoreFX(id, nextCount);
          broadcastMemoryRestored(id);
          if (nextCount >= FUTURE_EXHIBITS.length) {
            engineRef.current?.triggerAnniversaryBurst();
            showToast(dict.hud.auroraUnlocked);
          } else {
            soundEngine.playRestoreChord();
          }
        }}
        onTeleport={(ex) => {
          setSelectedExhibit(null);
          runOrDeferIn3D((eng) => eng.teleportToExhibit(ex.id, ex.position));
        }}
      />

      {/* Ephemeral Exhibition Submission Dialog */}
      <EphemeralSubmitDialog
        open={ephemeralOpen}
        locale={locale}
        dict={dict}
        onClose={() => setEphemeralOpen(false)}
        onCreate={handleSpawnCustomExhibit}
      />

      {/* Obscure AI Oracle Dialog (Central Monolith) */}
      <OracleDialog
        open={oracleOpen}
        locale={locale}
        dict={dict}
        onClose={() => setOracleOpen(false)}
        onSpawnExhibit={handleSpawnCustomExhibit}
        onEasterEgg={() => {
          engineRef.current?.triggerAnniversaryBurst();
          showToast(dict.oracle.easterEggTitle);
        }}
      />

      {/* Giant 3D TV Agentic AI & Quantum Command Center */}
      <AgenticCommandCenter
        open={commandOpen}
        locale={locale}
        dict={dict}
        simState={simState}
        onUpdateSim={setSimState}
        onStandUp={() => {
          setCommandOpen(false);
          engineRef.current?.standUpFromCommandChair();
        }}
      />

      {/* 2046 Explorer Passport & 3D Photo Snapshot Dialog */}
      <PassportDialog
        open={passportOpen}
        dict={dict}
        restoredCount={restoredIds.length}
        ephemeralCount={ephemeralExhibits.length}
        onCapture3DPhoto={() => engineRef.current?.capturePhotoDataUrl() ?? null}
        onClose={() => setPassportOpen(false)}
      />

      {/* Interactive Floor Plan Dialog */}
      <MiniMapDialog
        open={minimapOpen}
        locale={locale}
        dict={dict}
        playerPos={playerPos}
        peers={peers}
        activePing={activePing}
        onClose={() => setMinimapOpen(false)}
        onTeleport={(x, z, yaw) => runOrDeferIn3D((eng) => eng.teleportTo(x, z, yaw))}
        onOpenPortal={(slug) => setActiveArcadeSlug(slug)}
      />

      {/* Co-Op Squad Tactical Comms Overlay (3D mode) & Hub Dialog */}
      {viewMode === '3d' ? (
        <SquadTacticalOverlay
          locale={locale}
          dict={dict}
          onWaveLocal={() => engineRef.current?.triggerJumpWave()}
          onTeleportToPing={(ping) => {
            if (ping.kind === 'join_defi' && ping.portalSlug) {
              setActiveArcadeSlug(ping.portalSlug);
              return;
            }
            runOrDeferIn3D((eng) => eng.teleportTo(ping.x, ping.z, Math.PI));
          }}
        />
      ) : null}

      {/* Responsive 3D/2D Atari Arcade Cabinet CRT Overlay */}
      <AtariArcadeModal
        open={activeArcadeSlug !== null}
        slots={arcadeSlots}
        activeSlug={activeArcadeSlug}
        locale={locale}
        dict={dict}
        onSelectSlot={(slug) => {
          markStoryMilestone('arcade');
          setActiveArcadeSlug(slug);
        }}
        onSlotsUpdated={setArcadeSlots}
        onClose={() => setActiveArcadeSlug(null)}
      />

      <SquadHubDialog
        open={squadOpen}
        locale={locale}
        dict={dict}
        onClose={() => setSquadOpen(false)}
        onWarpToPeer={handleWarpToPeer}
      />
    </div>
  );
}
