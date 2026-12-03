'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import type { ExhibitItem, HallId } from '@/data/types';
import { EXHIBITS, FUTURE_EXHIBITS } from '@/data/exhibits';
import { HALLS, getHallById } from '@/data/halls';
import type { MuseumEngine } from '@/engine/MuseumEngine';
import type { InteractableTarget } from '@/engine/types';
import { createInitialLifeSimState, type LifeSimState } from '@/engine/AgenticLifeSimulator';
import { soundEngine } from '@/engine/SoundEngine';
import { useMuseum } from '@/store/MuseumContext';
import { useSquad } from '@/multiplayer/SquadContext';
import { M3Button } from '@/components/m3/M3Button';
import { LocaleSwitcher } from '@/components/common/LocaleSwitcher';
import { SquadHUDButton, SquadLiveRosterStrip, SquadTacticalOverlay, formatPingMessage } from '@/components/multiplayer/SquadHUD';
import { SquadHubDialog } from '@/components/multiplayer/SquadHubDialog';
import { IntroTimeJump } from './IntroTimeJump';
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

  const {
    localPlayer,
    peers,
    activePing,
    lastRemoteEmote,
    updateLocalPose,
    sendEmote,
    broadcastMemoryRestored,
    broadcastEphemeralCreated,
  } = useSquad();

  const engineRef = useRef<MuseumEngine | null>(null);
  const spawnedEphemeralIdsRef = useRef<Set<string>>(new Set(ephemeralExhibits.map((e) => e.id)));
  const [showIntro, setShowIntro] = useState(false);
  const [nearestTarget, setNearestTarget] = useState<InteractableTarget | null>(null);
  const [selectedExhibit, setSelectedExhibit] = useState<ExhibitItem | null>(null);
  const [ephemeralOpen, setEphemeralOpen] = useState(false);
  const [minimapOpen, setMinimapOpen] = useState(false);
  const [squadOpen, setSquadOpen] = useState(false);
  const [oracleOpen, setOracleOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [timeWarpYear, setTimeWarpYear] = useState(2046);
  const [simState, setSimState] = useState<LifeSimState>(() => createInitialLifeSimState());
  const [playerPos, setPlayerPos] = useState({ x: localPlayer.x, z: 5.2 });
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Clear activeDefi flag immediately when entering/returning to the Museum
  useEffect(() => {
    updateLocalPose({ activeDefi: null, viewMode });
  }, [updateLocalPose, viewMode]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    announce(msg);
    window.setTimeout(() => setToastMsg(null), 3600);
  }, [announce]);

  useEffect(() => {
    try {
      const seen = sessionStorage.getItem('chronos2046_intro_seen');
      if (!seen) setShowIntro(true);
    } catch {
      setShowIntro(true);
    }
  }, []);

  const handleDismissIntro = () => {
    soundEngine.playClick();
    setShowIntro(false);
    try {
      sessionStorage.setItem('chronos2046_intro_seen', '1');
    } catch {
      // Ignore
    }
  };

  // Sync live Agentic AI telemetry onto the Giant 3D TV screen
  useEffect(() => {
    engineRef.current?.updateTVScreen(
      locale,
      theme,
      simState.activeNews.headline[locale],
      `${simState.credits.toLocaleString()} CR`,
      simState.quantumJob.progress,
    );
  }, [locale, theme, simState]);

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
        soundEngine.playTeleport();
        router.push(`/${locale}/defis/${target.slug}`);
        return;
      }
      if (target.kind === 'ephemeral-kiosk') {
        soundEngine.playClick();
        setEphemeralOpen(true);
        return;
      }
      if (target.kind === 'monolith-oracle') {
        soundEngine.playClick();
        setOracleOpen(true);
        return;
      }
      if (target.kind === 'command-chair') {
        engineRef.current?.sitInCommandChair();
        setCommandOpen(true);
        return;
      }
      const found = [...EXHIBITS, ...ephemeralExhibits].find((e) => e.id === target.id);
      if (found) {
        soundEngine.playClick();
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
    engineRef.current?.spawnEphemeralExhibit(item, locale, theme);
    broadcastEphemeralCreated(item);
    soundEngine.playRestoreChord();
    showToast(dict.ephemeral.createdToast);
  };

  // Render remote ephemeral exhibits spawned by squad teammates in 3D
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    for (const item of ephemeralExhibits) {
      if (!spawnedEphemeralIdsRef.current.has(item.id)) {
        spawnedEphemeralIdsRef.current.add(item.id);
        eng.spawnEphemeralExhibit(item, locale, theme);
      }
    }
  }, [ephemeralExhibits, locale, theme]);

  // Spawn 3D Tactical Beacon on incoming ping & wave on remote emote
  useEffect(() => {
    if (!activePing) return;
    const msg = `${activePing.senderName}: ${formatPingMessage(activePing, locale, dict)}`;
    engineRef.current?.spawnTacticalPing3D(activePing.x, activePing.z, msg, activePing.senderColor);
  }, [activePing, locale, dict]);

  useEffect(() => {
    if (!lastRemoteEmote) return;
    engineRef.current?.triggerRemoteEmote(lastRemoteEmote.playerId);
  }, [lastRemoteEmote]);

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
      <header className="pointer-events-none fixed top-2.5 sm:top-3 inset-x-3 sm:ps-[102px] [@media(max-height:500px)]:ps-[90px] sm:pe-4 z-30 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto m3-surface-glass rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 flex items-center gap-2.5 sm:gap-3">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: currentHallColor }}
              aria-hidden="true"
            />
            <div className="leading-tight">
              <p className="m3-label-medium opacity-75 m-0 [@media(max-height:500px)]:hidden">{dict.brand.name}</p>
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

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="sm:hidden">
              <LocaleSwitcher currentLocale={locale} />
            </div>

            <M3Button
              variant="elevated"
              icon={soundEnabled ? 'volume' : 'volume_off'}
              aria-label={soundEnabled ? dict.hud.soundOn : dict.hud.soundOff}
              aria-pressed={soundEnabled}
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                soundEngine.setEnabled(next);
                if (next) soundEngine.playClick();
              }}
              className="!min-h-[42px] !min-w-[42px] !p-0"
            />

            <M3Button
              variant="elevated"
              icon="badge"
              aria-label={dict.hud.passport}
              onClick={() => setPassportOpen(true)}
              className="!min-h-[42px] !px-3"
            >
              <span className="hidden xl:inline">{dict.hud.passport}</span>
            </M3Button>

            <SquadHUDButton dict={dict} onOpenHub={() => setSquadOpen(true)} />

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
        </div>

        <SquadLiveRosterStrip
          locale={locale}
          dict={dict}
          onOpenHub={() => setSquadOpen(true)}
          onWarpToPeer={(peer) => {
            if (peer.activeDefi) {
              router.push(`/${locale}/defis/${peer.activeDefi}`);
              return;
            }
            setViewMode('3d');
            window.setTimeout(() => {
              engineRef.current?.teleportTo(
                peer.x - Math.sin(peer.yaw) * 1.35,
                peer.z - Math.cos(peer.yaw) * 1.35,
                peer.yaw,
              );
            }, 90);
          }}
        />

        {/* Row 2: Quick-Jump Hall Pills + Time-Warp Slider (Desktop & Tablet) */}
        {viewMode === '3d' ? (
          <div className="pointer-events-auto hidden md:flex [@media(max-height:500px)]:hidden flex-wrap items-center gap-1.5 w-fit">
            <div className="flex items-center gap-1 m3-surface-glass rounded-full p-1">
              <button
                type="button"
                onClick={() => engineRef.current?.teleportTo(0, 5.2, Math.PI)}
                className="px-2.5 py-1 rounded-full border-0 cursor-pointer m3-label-medium transition-colors"
                style={{
                  backgroundColor:
                    activeHallId === 'rotunda' ? 'var(--md-sys-color-primary-container)' : 'transparent',
                  color:
                    activeHallId === 'rotunda'
                      ? 'var(--md-sys-color-on-primary-container)'
                      : 'var(--md-sys-color-on-surface-variant)',
                }}
              >
                1 • {dict.hud.rotundaName}
              </button>
              {HALLS.map((hall, idx) => (
                <button
                  key={hall.id}
                  type="button"
                  onClick={() =>
                    engineRef.current?.teleportTo(
                      hall.spawnPosition[0],
                      hall.spawnPosition[1],
                      hall.spawnYaw,
                    )
                  }
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border-0 cursor-pointer m3-label-medium transition-colors"
                  style={{
                    backgroundColor:
                      activeHallId === hall.id ? 'var(--md-sys-color-secondary-container)' : 'transparent',
                    color:
                      activeHallId === hall.id
                        ? 'var(--md-sys-color-on-secondary-container)'
                        : 'var(--md-sys-color-on-surface-variant)',
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: hall.color }}
                    aria-hidden="true"
                  />
                  <span className="hidden 2xl:inline">{idx + 2} • {hall.title[locale]}</span>
                  <span className="2xl:hidden">{idx + 2} • {hall.title[locale].split(',')[0].split('&')[0].trim()}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 m3-surface-glass rounded-full px-3 py-1.5 w-fit">
              <label htmlFor="time-warp-range" className="m3-label-medium opacity-85">
                {dict.hud.timeWarp}: <strong style={{ color: 'var(--md-sys-color-tertiary)' }}>{timeWarpYear}</strong>
              </label>
              <input
                id="time-warp-range"
                type="range"
                min={2006}
                max={2046}
                value={timeWarpYear}
                onChange={(e) => {
                  const y = Number(e.target.value);
                  setTimeWarpYear(y);
                  engineRef.current?.setTimeWarpYear(y);
                }}
                className="w-24 cursor-pointer"
              />
            </div>
          </div>
        ) : null}
      </header>

      {/* Main Content: 3D Museum or Accessible 2D Gallery */}
      {viewMode === '3d' ? (
        <div className="w-full h-[calc(100dvh-74px)] sm:h-dvh">
          <MuseumCanvas3D
            locale={locale}
            initialX={localPlayer.x}
            localSuitColor={localPlayer.color}
            remotePlayers={peers}
            onEngineReady={(eng) => {
              engineRef.current = eng;
              if (eng) {
                eng.updateTVScreen(
                  locale,
                  theme,
                  simState.activeNews.headline[locale],
                  `${simState.credits.toLocaleString()} CR`,
                  simState.quantumJob.progress,
                );
              }
            }}
            onZoneChange={handleZoneChange}
            onNearestTargetChange={setNearestTarget}
            onActivateTarget={handleActivateTarget}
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
            onInteract={() => engineRef.current?.triggerInteract()}
          />
        </div>
      ) : (
        <MuseumGallery2D
          locale={locale}
          dict={dict}
          onSelectExhibit={(item) => setSelectedExhibit(item)}
          onTeleportExhibit={(ex) => {
            setViewMode('3d');
            window.setTimeout(() => {
              const dist = Math.hypot(ex.position[0], ex.position[2]) || 1;
              const nx = ex.position[0] / dist;
              const nz = ex.position[2] / dist;
              engineRef.current?.teleportTo(
                ex.position[0] - nx * 2.5,
                ex.position[2] - nz * 2.5,
                Math.atan2(nx, nz),
              );
            }, 120);
          }}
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
        onTeleport={(x, z, yaw) => {
          setViewMode('3d');
          engineRef.current?.teleportTo(x, z, yaw);
        }}
        onOpenPortal={(slug) => router.push(`/${locale}/defis/${slug}`)}
      />

      {/* Co-Op Squad Tactical Comms Overlay & Hub Dialog */}
      <SquadTacticalOverlay
        locale={locale}
        dict={dict}
        onWaveLocal={() => engineRef.current?.triggerJumpWave()}
        onTeleportToPing={(ping) => {
          if (ping.kind === 'join_defi' && ping.portalSlug) {
            router.push(`/${locale}/defis/${ping.portalSlug}`);
            return;
          }
          setViewMode('3d');
          window.setTimeout(() => {
            engineRef.current?.teleportTo(ping.x, ping.z, Math.PI);
          }, 90);
        }}
      />

      <SquadHubDialog
        open={squadOpen}
        locale={locale}
        dict={dict}
        onClose={() => setSquadOpen(false)}
        onWarpToPeer={(peer) => {
          if (peer.activeDefi) {
            router.push(`/${locale}/defis/${peer.activeDefi}`);
            return;
          }
          setViewMode('3d');
          window.setTimeout(() => {
            engineRef.current?.teleportTo(
              peer.x - Math.sin(peer.yaw) * 1.35,
              peer.z - Math.cos(peer.yaw) * 1.35,
              peer.yaw,
            );
          }, 90);
        }}
      />
    </div>
  );
}
