'use client';

import React from 'react';
import { HALLS } from '@/data/halls';
import { useArcadeSlots } from '@/arcade/useArcadeSlots';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import type { SquadPlayerState, TacticalPing } from '@/multiplayer/types';
import { M3Dialog } from '@/components/m3/M3Dialog';
import { M3Button } from '@/components/m3/M3Button';

export function MiniMapDialog({
  open,
  locale,
  dict,
  playerPos,
  peers = [],
  activePing = null,
  onClose,
  onTeleport,
  onOpenPortal,
}: {
  open: boolean;
  locale: Locale;
  dict: Dictionary;
  playerPos: { x: number; z: number };
  peers?: SquadPlayerState[];
  activePing?: TacticalPing | null;
  onClose: () => void;
  onTeleport: (x: number, z: number, yaw: number) => void;
  onOpenPortal: (slug: string) => void;
}) {
  const { slots: arcadeSlots } = useArcadeSlots();
  // Map expanded world [-48..48] -> SVG [0..280]
  const toSvg = (v: number) => 140 + (v / 48) * 124;

  return (
    <M3Dialog
      open={open}
      onClose={onClose}
      title={dict.minimap.title}
      closeLabel={dict.minimap.close}
    >
      <p className="m3-body-medium opacity-85 mt-0 mb-4">{dict.minimap.subtitle}</p>

      <div className="flex flex-col items-center gap-4">
        <svg
          role="img"
          aria-label={dict.minimap.title}
          viewBox="0 0 280 280"
          className="w-full max-w-[300px] rounded-3xl p-2"
          style={{
            backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
            border: '1px solid var(--md-sys-color-outline-variant)',
          }}
        >
          {/* Expanded Pavilion Corridors */}
          <rect x="124" y="18" width="32" height="244" rx="7" fill="var(--md-sys-color-surface-container-high)" />
          <rect x="18" y="124" width="244" height="32" rx="7" fill="var(--md-sys-color-surface-container-high)" />
          {/* Grand Rotunda */}
          <circle cx="140" cy="140" r="48" fill="var(--md-sys-color-surface-container)" stroke="var(--md-sys-color-primary)" strokeWidth="2" />
          {/* Monolith */}
          <circle cx="140" cy="140" r="9" fill="var(--md-sys-color-tertiary)" />
          {/* Active Tactical Ping Ring */}
          {activePing ? (
            <circle
              cx={toSvg(activePing.x)}
              cy={toSvg(activePing.z)}
              r="11"
              fill="none"
              stroke={activePing.senderColor}
              strokeWidth="2.5"
              strokeDasharray="4 3"
            />
          ) : null}
          {/* Remote Co-Op Teammate Dots */}
          {peers.map((peer) => (
            <circle
              key={peer.id}
              cx={toSvg(peer.x)}
              cy={toSvg(peer.z)}
              r="5.5"
              fill={peer.color}
              stroke="#070a14"
              strokeWidth="1.5"
            >
              <title>{peer.name}</title>
            </circle>
          ))}
          {/* Local Player dot */}
          <circle
            cx={toSvg(playerPos.x)}
            cy={toSvg(playerPos.z)}
            r="6.5"
            fill="var(--md-sys-color-secondary)"
            stroke="#ffffff"
            strokeWidth="2"
          />
        </svg>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
          <M3Button
            variant="tonal"
            icon="museum"
            onClick={() => {
              onTeleport(0, 7.2, Math.PI);
              onClose();
            }}
            className="!justify-start"
          >
            {dict.hud.rotundaName}
          </M3Button>
          <M3Button
            variant="tertiary"
            icon="tv"
            onClick={() => {
              onTeleport(0, 41.2, 0);
              onClose();
            }}
            className="!justify-start"
          >
            {dict.hud.commandLounge}
          </M3Button>
          {HALLS.map((hall) => (
            <M3Button
              key={hall.id}
              variant="outlined"
              onClick={() => {
                onTeleport(hall.spawnPosition[0], hall.spawnPosition[1], hall.spawnYaw);
                onClose();
              }}
              className="!justify-start"
              style={{ borderColor: hall.color }}
            >
              {hall.title[locale]}
            </M3Button>
          ))}
        </div>

        <div className="w-full pt-2" style={{ borderTop: '1px solid var(--md-sys-color-outline-variant)' }}>
          <p className="m3-label-medium opacity-75 mb-2">{dict.minimap.defiPortals}</p>
          <div className="flex flex-wrap gap-2">
            {arcadeSlots.slice(0, 5).map((p) => (
              <M3Button
                key={p.slug}
                variant="text"
                icon={p.icon}
                onClick={() => {
                  onClose();
                  onOpenPortal(p.slug);
                }}
                className="chronos-accent-ink"
                style={{ '--chronos-accent': p.accentColor } as React.CSSProperties}
              >
                #{p.slot} {p.title[locale]}
              </M3Button>
            ))}
          </div>
        </div>
      </div>
    </M3Dialog>
  );
}
