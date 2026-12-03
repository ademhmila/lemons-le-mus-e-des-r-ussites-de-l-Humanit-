'use client';

import React, { useEffect, useRef, useState } from 'react';
import { getHallById } from '@/data/halls';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useSquad } from '@/multiplayer/SquadContext';
import {
  CHARACTER_ARCHETYPES,
  SUIT_COLORS,
  type CharacterArchetype,
  type SquadPlayerState,
} from '@/multiplayer/types';
import { M3Dialog } from '@/components/m3/M3Dialog';
import { M3Button } from '@/components/m3/M3Button';
import { M3Icon } from '@/components/m3/M3Icon';

function legacyCopy(text: string): boolean {
  const prev = document.activeElement as HTMLElement | null;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    prev?.focus({ preventScroll: true });
  }
}

export function SquadHubDialog({
  open,
  locale,
  dict,
  onClose,
  onWarpToPeer,
}: {
  open: boolean;
  locale: Locale;
  dict: Dictionary;
  onClose: () => void;
  onWarpToPeer?: (peer: SquadPlayerState) => void;
}) {
  const {
    connectionMode,
    roomCode,
    localPlayer,
    peers,
    setLocalIdentity,
    connectRoom,
    disconnectRoom,
  } = useSquad();

  const [nameInput, setNameInput] = useState(localPlayer.name);
  const [selectedColor, setSelectedColor] = useState(localPlayer.color);
  const [selectedArch, setSelectedArch] = useState<CharacterArchetype>(localPlayer.archetype ?? 'chrono');
  const [roomInput, setRoomInput] = useState(roomCode ?? 'NUIT26');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setNameInput(localPlayer.name);
      setSelectedColor(localPlayer.color);
      setSelectedArch(localPlayer.archetype ?? 'chrono');
      setRoomInput(roomCode ?? 'NUIT26');
    }
  }, [open, localPlayer.name, localPlayer.color, localPlayer.archetype, roomCode]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const activeRoom =
    roomCode ??
    (roomInput
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 16) ||
      'NUIT26');

  const getInviteUrl = (forGuestTest = false) => {
    if (typeof window === 'undefined') return '';
    const u = new URL(window.location.href);
    u.searchParams.set('room', activeRoom);
    if (forGuestTest) u.searchParams.set('guest', '1');
    else u.searchParams.delete('guest');
    return u.toString();
  };

  const handleSaveAndJoin = (targetCode?: string) => {
    const code =
      (targetCode ?? roomInput)
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 16) || 'PUBLIC';
    setLocalIdentity(nameInput, selectedColor, selectedArch);
    setRoomInput(code);
    connectRoom(code);
  };

  const handleCreateRandomRoom = () => {
    const code = `N2I-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    setRoomInput(code);
    setLocalIdentity(nameInput, selectedColor, selectedArch);
    connectRoom(code);
  };

  const handleCopyInvite = async () => {
    const url = getInviteUrl(false);
    if (!url) return;
    if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);

    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      ok = legacyCopy(url);
    }

    setCopyState(ok ? 'copied' : 'failed');
    copyTimerRef.current = window.setTimeout(() => setCopyState('idle'), 2000);
  };

  const isConnected = connectionMode === 'cloudflare-ws' || connectionMode === 'local-broadcast';

  const formatLocation = (p: SquadPlayerState) => {
    if (p.activeDefi) return `${dict.squad.inDefiPrefix} (${p.activeDefi})`;
    if (p.zone === 'rotunda') return dict.hud.rotundaName;
    return getHallById(p.zone)?.title[locale] ?? dict.hud.rotundaName;
  };

  const allRoster = [localPlayer, ...peers];

  return (
    <M3Dialog open={open} onClose={onClose} title={dict.squad.title} closeLabel={dict.squad.close}>
      <div className="flex flex-col gap-5">
        <p className="m3-body-medium opacity-85 m-0">{dict.squad.subtitle}</p>

        {/* Friendly 1 -> 2 -> 3 Onboarding Strip */}
        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2 m-0 p-0 list-none">
          {[dict.squad.step1, dict.squad.step2, dict.squad.step3].map((stepText, idx) => (
            <li
              key={idx}
              className="px-3 py-2 rounded-2xl m3-label-medium"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-low)',
                border: '1px solid var(--md-sys-color-outline-variant)',
              }}
            >
              {stepText}
            </li>
          ))}
        </ol>

        {/* Step 1: Explorer Name, Character Archetype & Suit Color */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="m3-field">
            <span className="m3-label-large">{dict.squad.nameLabel}</span>
            <input
              type="text"
              maxLength={24}
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                setLocalIdentity(e.target.value, selectedColor, selectedArch);
              }}
              className="m3-input"
            />
          </label>

          <div className="m3-field">
            <span className="m3-label-large">{dict.squad.colorLabel}</span>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {SUIT_COLORS.map((c) => {
                const active = selectedColor.toLowerCase() === c.hex.toLowerCase();
                return (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={c.label}
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedColor(c.hex);
                      setLocalIdentity(nameInput, c.hex, selectedArch);
                    }}
                    className="w-10 h-10 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform"
                    style={{
                      backgroundColor: c.hex,
                      borderColor: active ? '#ffffff' : 'transparent',
                      transform: active ? 'scale(1.12)' : 'scale(1)',
                      color: '#061024',
                    }}
                  >
                    {active ? <M3Icon name="check" size={18} /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="m3-field">
          <span className="m3-label-large">{dict.ui.characterLabel}</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CHARACTER_ARCHETYPES.map((arch) => {
              const active = selectedArch === arch.id;
              return (
                <button
                  key={arch.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedArch(arch.id);
                    setLocalIdentity(nameInput, selectedColor, arch.id);
                  }}
                  className="p-2.5 rounded-2xl text-start cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active
                      ? 'var(--md-sys-color-secondary-container)'
                      : 'var(--md-sys-color-surface-container-low)',
                    color: active
                      ? 'var(--md-sys-color-on-secondary-container)'
                      : 'var(--md-sys-color-on-surface)',
                    border: active
                      ? '2px solid var(--md-sys-color-secondary)'
                      : '1px solid var(--md-sys-color-outline-variant)',
                  }}
                >
                  <p className="m3-label-large m-0 truncate">{arch.title[locale]}</p>
                  <p className="m3-label-medium opacity-75 m-0 truncate">{arch.role[locale]}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Crystal-Clear Connection Cards OR Active Connected Banner */}
        {!isConnected ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Option A: 1-Click Public Lobby */}
            <div
              className="p-4 rounded-2xl flex flex-col justify-between gap-3"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-low)',
                border: '1px solid var(--md-sys-color-secondary)',
              }}
            >
              <div>
                <h3 className="m3-title-medium m-0 mb-1">{dict.squad.publicCardTitle}</h3>
                <p className="m3-body-medium opacity-80 m-0">{dict.squad.publicCardDesc}</p>
              </div>
              <M3Button variant="filled" icon="radar" onClick={() => handleSaveAndJoin('PUBLIC')}>
                {dict.squad.publicLobbyBtn}
              </M3Button>
            </div>

            {/* Option B: Private Room Code Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveAndJoin();
              }}
              className="p-4 rounded-2xl flex flex-col justify-between gap-3"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-low)',
                border: '1px solid var(--md-sys-color-outline-variant)',
              }}
            >
              <div>
                <h3 className="m3-title-medium m-0 mb-1">{dict.squad.privateCardTitle}</h3>
                <p className="m3-body-medium opacity-80 m-0 mb-2">{dict.squad.privateCardDesc}</p>
                <label className="m3-field">
                  <span className="visually-hidden">{dict.squad.roomCodeLabel}</span>
                  <input
                    type="text"
                    maxLength={16}
                    value={roomInput}
                    onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                    placeholder="NUIT26"
                    className="m3-input uppercase font-semibold tracking-wider"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <M3Button type="submit" variant="tonal" icon="groups" className="flex-1">
                  {dict.squad.joinBtn}
                </M3Button>
                <M3Button type="button" variant="outlined" icon="add" onClick={handleCreateRandomRoom}>
                  {dict.squad.newRoomBtn}
                </M3Button>
              </div>
            </form>
          </div>
        ) : (
          <div
            className="p-4 rounded-2xl flex flex-col gap-3"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-low)',
              border: '2px solid var(--md-sys-color-secondary)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                <div>
                  <p className="m3-label-medium opacity-75 m-0">{dict.squad.activeRoomLabel}</p>
                  <p className="m3-title-large m-0 tracking-wider">{roomCode}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className="px-3 py-1 rounded-full m3-label-medium"
                  style={{
                    backgroundColor: 'var(--md-sys-color-secondary-container)',
                    color: 'var(--md-sys-color-on-secondary-container)',
                  }}
                >
                  {connectionMode === 'cloudflare-ws' ? dict.squad.wsBadge : dict.squad.localBadge}
                </span>
                <M3Button variant="outlined" onClick={disconnectRoom} className="!min-h-[38px] !px-3.5">
                  {dict.squad.leaveBtn}
                </M3Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="relative inline-flex items-center gap-2">
                <M3Button
                  variant="elevated"
                  icon={copyState === 'copied' ? 'check' : 'content_copy'}
                  onClick={handleCopyInvite}
                  className="!min-h-[40px] !px-3.5"
                >
                  {dict.squad.copyInviteBtn}
                </M3Button>
                <span
                  role="status"
                  className={`m3-label-medium px-2.5 py-1 rounded-full transition-opacity duration-150 ${
                    copyState === 'idle' ? 'opacity-0 pointer-events-none' : 'opacity-100'
                  }`}
                  style={{
                    backgroundColor: 'var(--md-sys-color-secondary-container)',
                    color: 'var(--md-sys-color-on-secondary-container)',
                  }}
                >
                  {copyState === 'copied'
                    ? dict.squad.copiedText
                    : copyState === 'failed'
                      ? dict.squad.copyFailedText
                      : ''}
                </span>
              </span>

              <M3Button
                variant="tonal"
                icon="open_in_new"
                onClick={() => window.open(getInviteUrl(true), '_blank', 'noopener,noreferrer')}
                className="!min-h-[40px]"
              >
                {dict.squad.openSecondTabBtn}
              </M3Button>
            </div>
          </div>
        )}

        {/* Step 3: Live Squad Roster */}
        <div>
          <h3 className="m3-title-medium m-0 mb-2.5">
            {dict.squad.rosterTitle} ({allRoster.length}/8)
          </h3>

          <ul className="flex flex-col gap-2 m-0 p-0 list-none">
            {allRoster.map((p) => {
              const isSelf = p.id === localPlayer.id;
              return (
                <li
                  key={p.id}
                  className="p-3 rounded-2xl flex flex-wrap items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: p.color }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="m3-label-large m-0 truncate">
                        {p.name} {isSelf ? '★' : ''}
                      </p>
                      <p className="m3-label-medium opacity-75 m-0 truncate">
                        {formatLocation(p)} • {p.viewMode === '2d' ? dict.squad.mode2dTag : '3D'}
                      </p>
                    </div>
                  </div>

                  {!isSelf && onWarpToPeer ? (
                    <M3Button
                      variant="tonal"
                      icon="compass"
                      onClick={() => {
                        onWarpToPeer(p);
                        onClose();
                      }}
                      className="!min-h-[36px] !px-3.5"
                    >
                      {dict.squad.joinTeammateBtn}
                    </M3Button>
                  ) : null}
                </li>
              );
            })}
          </ul>

          {peers.length === 0 ? (
            <p className="m3-body-medium opacity-75 mt-2.5 mb-0">{dict.squad.emptyRoster}</p>
          ) : null}
        </div>
      </div>
    </M3Dialog>
  );
}
