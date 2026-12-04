'use client';

import React, { useEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import { getHallById } from '@/data/halls';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useMuseum } from '@/store/MuseumContext';
import { useSquad } from '@/multiplayer/SquadContext';
import type { SquadPlayerState, TacticalPing } from '@/multiplayer/types';
import { M3Button } from '@/components/m3/M3Button';
import { M3Icon } from '@/components/m3/M3Icon';

export function formatPingMessage(ping: TacticalPing, locale: Locale, dict: Dictionary): string {
  const hallTitle = ping.hallId ? getHallById(ping.hallId)?.title[locale] : undefined;
  switch (ping.kind) {
    case 'restore_hall':
      return hallTitle ? `${dict.squad.pingRestoreHall} (${hallTitle})` : dict.squad.pingRestoreHall;
    case 'join_portals':
      return dict.squad.pingJoinPortals;
    case 'join_defi':
      return ping.portalSlug
        ? `${dict.squad.pingJoinDefi} (${ping.portalSlug})`
        : dict.squad.pingJoinDefi;
    case 'come_here':
    default:
      return hallTitle ? `${dict.squad.pingComeHere} (${hallTitle})` : dict.squad.pingComeHere;
  }
}

/**
 * Top HUD Co-Op Entry Button: always displays a clear label ("Co-Op" / "جماعي")
 * plus live player count & room code when connected.
 */
export function SquadHUDButton({
  dict,
  onOpenHub,
}: {
  dict: Dictionary;
  onOpenHub: () => void;
}) {
  const { connectionMode, roomCode, peers, localPlayer } = useSquad();
  const { motionPaused } = useMuseum();
  const dotsRef = useRef<HTMLSpanElement>(null);

  const isConnected = connectionMode === 'cloudflare-ws' || connectionMode === 'local-broadcast';
  const totalOnline = 1 + peers.length;

  useEffect(() => {
    const el = dotsRef.current;
    if (!el || motionPaused) return;
    animate(el, {
      scale: [0.85, 1.15, 1],
      duration: 400,
      ease: 'out(3)',
    });
  }, [peers.length, motionPaused]);

  return (
    <button
      type="button"
      onClick={onOpenHub}
      aria-label={dict.squad.buttonLabel}
      className="m3-btn m3-btn--elevated !min-h-[42px] !px-3 gap-2"
      style={
        isConnected
          ? {
              borderColor: 'var(--md-sys-color-secondary)',
              boxShadow: '0 0 14px var(--chronos-glow-secondary)',
            }
          : undefined
      }
    >
      <M3Icon name="groups" size={20} />
      <span ref={dotsRef} className="inline-flex items-center gap-1" aria-hidden="true">
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: localPlayer.color }}
        />
        {peers.slice(0, 3).map((p) => (
          <span
            key={p.id}
            className="w-2.5 h-2.5 rounded-full -ms-1 border"
            style={{
              backgroundColor: p.color,
              borderColor: 'var(--md-sys-color-surface)',
            }}
          />
        ))}
      </span>
      <span className="m3-label-large hidden xl:inline">
        {isConnected ? `${totalOnline}/8 ${dict.squad.onlineLabel}` : dict.squad.buttonLabel}
      </span>
      <span className="m3-label-large xl:hidden">
        {isConnected ? `${totalOnline}/8` : dict.squad.shortLabel}
      </span>
      {isConnected && roomCode ? (
        <span
          className="hidden sm:inline px-2 py-0.5 rounded-full m3-label-medium"
          style={{
            backgroundColor: 'var(--md-sys-color-secondary-container)',
            color: 'var(--md-sys-color-on-secondary-container)',
          }}
        >
          {roomCode}
        </span>
      ) : null}
    </button>
  );
}

/**
 * Compact non-blocking live teammate pills under top-start HUD when connected,
 * allowing 1-click warp directly to any online friend without opening a dialog.
 */
export function SquadLiveRosterStrip({
  locale,
  dict,
  onOpenHub,
  onWarpToPeer,
}: {
  locale: Locale;
  dict: Dictionary;
  onOpenHub: () => void;
  onWarpToPeer: (peer: SquadPlayerState) => void;
}) {
  const { connectionMode, roomCode, peers } = useSquad();
  const isConnected = connectionMode === 'cloudflare-ws' || connectionMode === 'local-broadcast';
  if (!isConnected || peers.length === 0) return null;

  return (
    <div className="pointer-events-auto hidden sm:flex [@media(max-height:500px)]:hidden flex-wrap items-center gap-1.5 m3-surface-glass rounded-full px-3 py-1 w-fit">
      <button
        type="button"
        onClick={onOpenHub}
        className="flex items-center gap-1.5 border-0 bg-transparent cursor-pointer px-1.5 py-0.5 m3-label-medium"
        style={{ color: 'var(--md-sys-color-secondary)' }}
      >
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
        <span>{roomCode}</span>
      </button>

      {peers.length === 0 ? (
        <button
          type="button"
          onClick={onOpenHub}
          className="px-2.5 py-0.5 rounded-full border-0 cursor-pointer m3-label-medium"
          style={{
            backgroundColor: 'var(--md-sys-color-surface-container-highest)',
            color: 'var(--md-sys-color-on-surface)',
          }}
        >
          {dict.squad.aloneChip}
        </button>
      ) : (
        peers.slice(0, 4).map((p) => {
          const loc = p.activeDefi
            ? `🎮 ${p.activeDefi}`
            : p.zone === 'rotunda'
              ? dict.hud.rotundaName
              : getHallById(p.zone)?.title[locale]?.split(',')[0] ?? p.zone;

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onWarpToPeer(p)}
              title={dict.squad.joinTeammateBtn}
              className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border-0 cursor-pointer m3-label-medium transition-transform hover:scale-105"
              style={{
                backgroundColor: 'var(--md-sys-color-secondary-container)',
                color: 'var(--md-sys-color-on-secondary-container)',
              }}
            >
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
              <span className="max-w-[90px] truncate">{p.name}</span>
              <span className="opacity-75 hidden md:inline">• {loc}</span>
            </button>
          );
        })
      )}
    </div>
  );
}

export function SquadTacticalOverlay({
  locale,
  dict,
  onWaveLocal,
  onTeleportToPing,
}: {
  locale: Locale;
  dict: Dictionary;
  onWaveLocal: () => void;
  onTeleportToPing: (ping: TacticalPing) => void;
}) {
  const { connectionMode, activePing, clearActivePing, sendTacticalPing, sendEmote } = useSquad();
  const { motionPaused } = useMuseum();
  const [barExpanded, setBarExpanded] = useState(false);
  const pingBannerRef = useRef<HTMLDivElement>(null);

  const isConnected = connectionMode === 'cloudflare-ws' || connectionMode === 'local-broadcast';

  useEffect(() => {
    const el = pingBannerRef.current;
    if (!el || !activePing || motionPaused) return;
    animate(el, {
      translateY: [-14, 0],
      opacity: [0, 1],
      duration: 320,
      ease: 'out(3)',
    });
  }, [activePing, motionPaused]);

  if (!isConnected) return null;

  return (
    <>
      {/* Tactical Comms Trigger + Collapsible Pill Bar */}
      <div className="pointer-events-none fixed bottom-36 lg:bottom-16 end-3 sm:end-5 z-25 flex flex-col items-end gap-2 [@media(max-height:500px)]:hidden">
        {barExpanded ? (
          <div className="pointer-events-auto m3-surface-glass rounded-3xl p-2 flex flex-wrap justify-end gap-1.5 max-w-[330px]">
            <M3Button
              variant="tonal"
              icon="radar"
              onClick={() => {
                sendTacticalPing('come_here');
                setBarExpanded(false);
              }}
              className="!min-h-[38px] !px-3.5 m3-label-medium"
            >
              {dict.squad.pingComeHere}
            </M3Button>
            <M3Button
              variant="tonal"
              icon="sparkle"
              onClick={() => {
                sendTacticalPing('restore_hall');
                setBarExpanded(false);
              }}
              className="!min-h-[38px] !px-3.5 m3-label-medium"
            >
              {dict.squad.pingRestoreHall}
            </M3Button>
            <M3Button
              variant="tonal"
              icon="extension"
              onClick={() => {
                sendTacticalPing('join_portals', { x: 0, z: 4.5, hallId: 'rotunda' });
                setBarExpanded(false);
              }}
              className="!min-h-[38px] !px-3.5 m3-label-medium"
            >
              {dict.squad.pingJoinPortals}
            </M3Button>
            <M3Button
              variant="tertiary"
              icon="waving_hand"
              onClick={() => {
                onWaveLocal();
                sendEmote('wave');
                setBarExpanded(false);
              }}
              className="!min-h-[38px] !px-3.5 m3-label-medium"
            >
              {dict.squad.emoteWave}
            </M3Button>
          </div>
        ) : null}

        <M3Button
          variant={barExpanded ? 'filled' : 'elevated'}
          icon="radar"
          aria-expanded={barExpanded}
          aria-label={dict.squad.tacticalToggle}
          onClick={() => setBarExpanded((v) => !v)}
          className="pointer-events-auto !min-h-[42px] !px-3.5"
        >
          <span className="hidden md:inline">{dict.squad.tacticalToggle}</span>
        </M3Button>
      </div>

      {/* Incoming Auto-Translated Tactical Ping Notification */}
      {activePing ? (
        <div
          ref={pingBannerRef}
          role="region"
          aria-label={dict.squad.tacticalToggle}
          className="fixed top-20 sm:top-24 start-1/2 -translate-x-1/2 z-40 m3-surface-glass rounded-3xl px-4 py-2.5 flex flex-wrap items-center gap-3 max-w-[92vw]"
          style={{ borderInlineStart: `5px solid ${activePing.senderColor}` }}
        >
          <span
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: activePing.senderColor }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="m3-label-medium opacity-75 m-0">{activePing.senderName}</p>
            <p className="m3-label-large m-0">{formatPingMessage(activePing, locale, dict)}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <M3Button
              variant="filled"
              icon="compass"
              onClick={() => {
                onTeleportToPing(activePing);
                clearActivePing();
              }}
              className="!min-h-[34px] !px-3"
            >
              {dict.squad.teleportToPing}
            </M3Button>
            <M3Button
              variant="icon"
              icon="close"
              aria-label={dict.squad.dismissPing}
              onClick={clearActivePing}
              className="!min-w-[34px] !min-h-[34px]"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
