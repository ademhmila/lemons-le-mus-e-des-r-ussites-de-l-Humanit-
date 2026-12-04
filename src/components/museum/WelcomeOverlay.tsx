'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createScope, createTimeline, stagger } from 'animejs';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useSquad } from '@/multiplayer/SquadContext';
import {
  CHARACTER_ARCHETYPES,
  SUIT_COLORS,
  type CharacterArchetype,
} from '@/multiplayer/types';
import { M3Button } from '@/components/m3/M3Button';
import { M3Icon } from '@/components/m3/M3Icon';
import { LocaleSwitcher } from '@/components/common/LocaleSwitcher';

type WelcomeStep = 'setup' | 'group' | 'room-ready';

function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => fallbackCopy(text),
    );
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  const prev = document.activeElement as HTMLElement | null;
  const area = Object.assign(document.createElement('textarea'), { value: text });
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(area);
  area.select();
  try {
    return document.execCommand('copy');
  } finally {
    area.remove();
    prev?.focus({ preventScroll: true });
  }
}

/** Crisp inline silhouette badge reflecting each of the 4 3D character models. */
function ArchetypePreview({ id, color }: { id: CharacterArchetype; color: string }) {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill={color} fillOpacity="0.16" stroke={color} strokeWidth="1.5" />
      {id === 'chrono' ? (
        <>
          <rect x="13" y="18" width="14" height="12" rx="4" fill={color} />
          <circle cx="20" cy="12" r="5.5" fill="#F1F4FF" />
          <rect x="16" y="10" width="8" height="3.5" rx="1.75" fill="#3A7BFF" />
        </>
      ) : id === 'nova' ? (
        <>
          <ellipse cx="20" cy="19" rx="13" ry="6" stroke="#58E6D3" strokeWidth="1.6" />
          <path d="M13 31L16 18H24L27 31H13Z" fill={color} />
          <circle cx="20" cy="12" r="5" fill="#F1F4FF" />
          <circle cx="9" cy="15" r="2.2" fill="#58E6D3" />
          <circle cx="31" cy="15" r="2.2" fill="#58E6D3" />
        </>
      ) : id === 'titan' ? (
        <>
          <rect x="10" y="16" width="20" height="14" rx="3" fill={color} />
          <rect x="13" y="8" width="14" height="8" rx="2" fill="#DBE3F7" />
          <rect x="15" y="10.5" width="10" height="2.6" rx="1" fill="#FF9F1C" />
          <line x1="15" y1="8" x2="15" y2="4.5" stroke="#58E6D3" strokeWidth="1.8" />
          <line x1="25" y1="8" x2="25" y2="4.5" stroke="#58E6D3" strokeWidth="1.8" />
        </>
      ) : (
        <>
          <path d="M13 13L15.5 6L18.5 11" fill="#FF70B5" />
          <path d="M27 13L24.5 6L21.5 11" fill="#FF70B5" />
          <circle cx="20" cy="13" r="5" fill="#151C35" />
          <rect x="14" y="18" width="12" height="11" rx="4" fill={color} />
          <path d="M26 26C30 26 32 23 31 19" stroke="#FF70B5" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function WelcomeOverlay({
  locale,
  dict,
  motionPaused,
  initialRoomCode,
  onEnter,
}: {
  locale: Locale;
  dict: Dictionary;
  motionPaused: boolean;
  initialRoomCode: string | null;
  onEnter: () => void;
}) {
  const {
    roomCode,
    localPlayer,
    peers,
    setLocalIdentity,
    connectRoom,
    disconnectRoom,
  } = useSquad();

  const [step, setStep] = useState<WelcomeStep>('setup');
  const [nameInput, setNameInput] = useState(localPlayer.name);
  const [selectedColor, setSelectedColor] = useState(localPlayer.color);
  const [selectedArch, setSelectedArch] = useState<CharacterArchetype>(localPlayer.archetype ?? 'chrono');
  const [joinInput, setJoinInput] = useState(initialRoomCode ?? '');
  const [activeRoom, setActiveRoom] = useState(initialRoomCode ?? roomCode ?? '');
  const [copiedWhat, setCopiedWhat] = useState<'code' | 'link' | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setNameInput(localPlayer.name);
    setSelectedColor(localPlayer.color);
    setSelectedArch(localPlayer.archetype ?? 'chrono');
  }, [localPlayer.name, localPlayer.color, localPlayer.archetype]);

  useEffect(() => {
    if (roomCode && step === 'room-ready') setActiveRoom(roomCode);
  }, [roomCode, step]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || motionPaused) return;
    const scope = createScope({
      root,
      mediaQueries: { reduceMotion: '(prefers-reduced-motion: reduce)' },
    }).add((self) => {
      if (self?.matches.reduceMotion) return;
      createTimeline({ defaults: { ease: 'out(3)' } }).add('.welcome-stagger', {
        opacity: [0, 1],
        translateY: [16, 0],
        duration: 400,
        delay: stagger(60),
      });
    });
    return () => scope.revert();
  }, [motionPaused, step]);

  const inviteUrl = (() => {
    if (typeof window === 'undefined' || !activeRoom) return '';
    const u = new URL(window.location.href);
    u.searchParams.set('room', activeRoom);
    u.searchParams.delete('guest');
    return u.toString();
  })();

  const syncProfile = (name = nameInput, color = selectedColor, arch = selectedArch) => {
    setLocalIdentity(name, color, arch);
  };

  const handleSolo = () => {
    syncProfile();
    disconnectRoom();
    onEnter();
  };

  const enterRoomStep = (rawCode: string) => {
    const clean =
      rawCode
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 16) || 'PUBLIC';
    syncProfile();
    setActiveRoom(clean);
    connectRoom(clean);
    setStep('room-ready');
  };

  const handleCreateRoom = () => {
    const code = `N2I-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    enterRoomStep(code);
  };

  const handleCopy = async (what: 'code' | 'link', text: string) => {
    if (!text) return;
    const ok = await copyText(text);
    if (ok) {
      setCopiedWhat(what);
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedWhat((cur) => (cur === what ? null : cur));
      }, 2000);
    }
  };

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={dict.ui.prepareTitle}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto overscroll-contain"
      style={{
        background:
          'radial-gradient(circle at 50% 18%, color-mix(in oklab, var(--md-sys-color-primary-container) 52%, var(--md-sys-color-surface)) 0%, var(--md-sys-color-surface) 78%)',
      }}
    >
      <div className="m3-surface-glass rounded-[28px] p-5 sm:p-7 max-w-2xl w-full flex flex-col gap-4 sm:gap-5 my-auto">
        {/* Top bar: brand + prominent Language Switcher */}
        <div className="welcome-stagger flex flex-wrap items-center justify-between gap-2.5">
          <span
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full m3-label-medium"
            style={{
              backgroundColor: 'var(--md-sys-color-tertiary-container)',
              color: 'var(--md-sys-color-on-tertiary-container)',
            }}
          >
            <M3Icon name="sparkle" size={16} />
            {dict.brand.name} • {dict.ui.welcomeKicker}
          </span>
          <LocaleSwitcher currentLocale={locale} />
        </div>

        {/* Step 1: Prepare Language, 4 Characters, Color & Mode (Solo vs Group) */}
        {step === 'setup' ? (
          <>
            <div className="welcome-stagger">
              <h1 className="m3-headline-large m-0">{dict.ui.prepareTitle}</h1>
              <p className="m3-body-medium opacity-80 mt-1 mb-0">{dict.ui.prepareSubtitle}</p>
            </div>

            {/* 4 Distinct 3D Explorer Archetypes */}
            <div className="welcome-stagger flex flex-col gap-2">
              <span className="m3-label-large">{dict.ui.characterLabel}</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {CHARACTER_ARCHETYPES.map((arch) => {
                  const active = selectedArch === arch.id;
                  return (
                    <button
                      key={arch.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedArch(arch.id);
                        setSelectedColor(arch.defaultColor);
                        setLocalIdentity(nameInput, arch.defaultColor, arch.id);
                      }}
                      className="p-3 rounded-2xl text-start flex flex-col items-start gap-2 cursor-pointer transition-transform hover:scale-[1.02]"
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
                      <ArchetypePreview id={arch.id} color={active ? selectedColor : arch.defaultColor} />
                      <div className="min-w-0 w-full">
                        <p className="m3-label-large m-0 truncate">{arch.title[locale]}</p>
                        <p className="m3-label-medium opacity-75 m-0 truncate">{arch.role[locale]}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nickname + Suit Color */}
            <div className="welcome-stagger grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <label className="m3-field">
                <span className="m3-label-large">{dict.ui.nameLabel}</span>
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
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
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
                        className="w-9 h-9 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform"
                        style={{
                          backgroundColor: c.hex,
                          borderColor: active ? '#ffffff' : 'transparent',
                          transform: active ? 'scale(1.12)' : 'scale(1)',
                          color: '#061024',
                        }}
                      >
                        {active ? <M3Icon name="check" size={16} /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Mode Launch Buttons: Solo OR Create/Join Group Room */}
            <div className="welcome-stagger grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <M3Button variant="tonal" icon="person" onClick={handleSolo} className="w-full !min-h-[50px]">
                {dict.ui.playSoloBtn}
              </M3Button>

              {initialRoomCode ? (
                <M3Button
                  variant="filled"
                  icon="groups"
                  onClick={() => enterRoomStep(initialRoomCode)}
                  className="w-full !min-h-[50px]"
                >
                  {dict.ui.enterRoomBtn} ({initialRoomCode})
                </M3Button>
              ) : (
                <M3Button
                  variant="filled"
                  icon="groups"
                  onClick={() => setStep('group')}
                  className="w-full !min-h-[50px]"
                >
                  {dict.ui.playGroupBtn}
                </M3Button>
              )}
            </div>
          </>
        ) : null}

        {/* Step 2: Create or Join a Room */}
        {step === 'group' ? (
          <>
            <div className="welcome-stagger flex items-center justify-between gap-2">
              <h1 className="m3-headline-medium m-0">{dict.ui.groupTitle}</h1>
              <M3Button variant="text" onClick={() => setStep('setup')} className="!min-h-[38px]">
                {dict.ui.backBtn}
              </M3Button>
            </div>

            <div className="welcome-stagger grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div
                className="p-4 rounded-2xl flex flex-col justify-between gap-3"
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container-low)',
                  border: '1px solid var(--md-sys-color-secondary)',
                }}
              >
                <div>
                  <h2 className="m3-title-medium m-0">{dict.ui.createRoomTitle}</h2>
                  <p className="m3-body-medium opacity-80 mt-1 mb-0">{dict.ui.createRoomDesc}</p>
                </div>
                <M3Button variant="filled" icon="add" onClick={handleCreateRoom}>
                  {dict.ui.createRoomBtn}
                </M3Button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  enterRoomStep(joinInput || 'PUBLIC');
                }}
                className="p-4 rounded-2xl flex flex-col justify-between gap-3"
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container-low)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                }}
              >
                <div>
                  <h2 className="m3-title-medium m-0">{dict.ui.joinRoomTitle}</h2>
                  <p className="m3-body-medium opacity-80 mt-1 mb-2">{dict.ui.joinRoomDesc}</p>
                  <label className="m3-field">
                    <span className="visually-hidden">{dict.squad.roomCodeLabel}</span>
                    <input
                      type="text"
                      maxLength={16}
                      value={joinInput}
                      onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                      placeholder={dict.ui.joinCodePlaceholder}
                      className="m3-input uppercase font-semibold tracking-wider"
                    />
                  </label>
                </div>
                <M3Button type="submit" variant="tonal" icon="login">
                  {dict.ui.joinBtn}
                </M3Button>
              </form>
            </div>

            <div className="welcome-stagger flex justify-center">
              <M3Button variant="text" icon="radar" onClick={() => enterRoomStep('PUBLIC')}>
                {dict.ui.publicRoomBtn}
              </M3Button>
            </div>
          </>
        ) : null}

        {/* Step 3: Room Ready — Big Code + Invite URL + Enter */}
        {step === 'room-ready' ? (
          <>
            <div className="welcome-stagger flex items-center justify-between gap-2">
              <div>
                <h1 className="m3-headline-medium m-0">{dict.ui.roomReadyTitle}</h1>
                <p className="m3-body-medium opacity-80 mt-1 mb-0">{dict.ui.roomReadyDesc}</p>
              </div>
              <M3Button variant="text" onClick={() => setStep('setup')} className="!min-h-[38px]">
                {dict.ui.backBtn}
              </M3Button>
            </div>

            <div
              className="welcome-stagger p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-low)',
                border: '2px solid var(--md-sys-color-secondary)',
              }}
            >
              <div>
                <p className="m3-label-medium opacity-75 m-0">{dict.ui.roomCodeCaption}</p>
                <p className="m3-headline-medium m-0 tracking-widest" dir="ltr">
                  {activeRoom}
                </p>
              </div>
              <M3Button
                variant="tonal"
                icon={copiedWhat === 'code' ? 'check' : 'content_copy'}
                onClick={() => handleCopy('code', activeRoom)}
              >
                {copiedWhat === 'code' ? dict.ui.copiedText : dict.ui.copyCodeBtn}
              </M3Button>
            </div>

            <div
              className="welcome-stagger p-3.5 rounded-2xl flex flex-col gap-2"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                border: '1px solid var(--md-sys-color-outline-variant)',
              }}
            >
              <span className="m3-label-medium opacity-75">{dict.ui.inviteLinkCaption}</span>
              <code className="text-xs opacity-90 break-all" dir="ltr">
                {inviteUrl}
              </code>
              <div className="flex flex-wrap gap-2 pt-1">
                <M3Button
                  variant="elevated"
                  icon={copiedWhat === 'link' ? 'check' : 'link'}
                  onClick={() => handleCopy('link', inviteUrl)}
                  className="!min-h-[40px]"
                >
                  {copiedWhat === 'link' ? dict.ui.copiedText : dict.ui.copyLinkBtn}
                </M3Button>
                {canShare ? (
                  <M3Button
                    variant="outlined"
                    icon="share"
                    onClick={() => navigator.share({ title: dict.brand.name, url: inviteUrl }).catch(() => {})}
                    className="!min-h-[40px]"
                  >
                    {dict.ui.shareBtn}
                  </M3Button>
                ) : null}
              </div>
            </div>

            <div className="welcome-stagger flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="inline-flex items-center gap-2 m3-label-large">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                {1 + peers.length}/8 {dict.ui.playersHere}
              </span>
              <M3Button variant="filled" icon="museum" onClick={onEnter}>
                {dict.ui.enterMuseumBtn}
              </M3Button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
