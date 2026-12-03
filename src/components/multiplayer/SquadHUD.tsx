'use client';

import React, { useEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import { getHallById } from '@/data/halls';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useMuseum } from '@/store/MuseumContext';
import { useSquad } from '@/multiplayer/SquadContext';
import type { TacticalPing } from '@/multiplayer/types';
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
 * Compact top HUD Co-Op Squad Pill + Collapsible Tactical Comms Bar
 * + Non-intrusive Auto-Translated Ping Notification Banner.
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
      scale: [0.85, 1.12, 1],
      duration: 420,
      ease: 'out(3)',
    });
  }, [peers.length, motionPaused]);

  return (
    <button
      type="button"
      onClick={onOpenHub}
      aria-label={dict.squad.buttonLabel}
      className="m3-btn m3-btn--elevated !min-h-[42px] !px-3 gap-2"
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
            className="w-2.5 h-2.5 rounded-full -ms-1 border border-[#0b0e1a]"
            style={{ backgroundColor: p.color }}
          />
        ))}
      </span>
      <span className="m3-label-large hidden xl:inline">
        {isConnected ? `${totalOnline} ${dict.squad.onlineLabel}` : dict.squad.soloLabel}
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
      <div className="pointer-events-none fixed bottom-24 lg:bottom-20 end-3 sm:end-5 z-25 flex flex-col items-end gap-2 [@media(max-height:500px)]:hidden">
        {barExpanded ? (
          <div className="pointer-events-auto m3-surface-glass rounded-3xl p-2 flex flex-wrap justify-end gap-1.5 max-w-[320px]">
            <M3Button
              variant="tonal"
              icon="radar"
              onClick={() => sendTacticalPing('come_here')}
              className="!min-h-[36px] !px-3 m3-label-medium"
            >
              {dict.squad.pingComeHere}
            </M3Button>
            <M3Button
              variant="tonal"
              icon="sparkle"
              onClick={() => sendTacticalPing('restore_hall')}
              className="!min-h-[36px] !px-3 m3-label-medium"
            >
              {dict.squad.pingRestoreHall}
            </M3Button>
            <M3Button
              variant="tonal"
              icon="extension"
              onClick={() => sendTacticalPing('join_portals', { x: 0, z: 4.5, hallId: 'rotunda' })}
              className="!min-h-[36px] !px-3 m3-label-medium"
            >
              {dict.squad.pingJoinPortals}
            </M3Button>
            <M3Button
              variant="tertiary"
              icon="waving_hand"
              onClick={() => {
                onWaveLocal();
                sendEmote('wave');
              }}
              className="!min-h-[36px] !px-3 m3-label-medium"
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
