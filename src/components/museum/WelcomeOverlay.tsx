'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createScope, createTimeline, stagger } from 'animejs';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useSquad } from '@/multiplayer/SquadContext';
import { SUIT_COLORS } from '@/multiplayer/types';
import { M3Button } from '@/components/m3/M3Button';
import { M3Icon } from '@/components/m3/M3Icon';
import { LocaleSwitcher } from '@/components/common/LocaleSwitcher';

type WelcomeStep = 'choice' | 'group' | 'room-ready';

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

  const [step, setStep] = useState<WelcomeStep>(initialRoomCode ? 'room-ready' : 'choice');
  const [nameInput, setNameInput] = useState(localPlayer.name);
  const [selectedColor, setSelectedColor] = useState(localPlayer.color);
  const [joinInput, setJoinInput] = useState(initialRoomCode ?? '');
  const [activeRoom, setActiveRoom] = useState(initialRoomCode ?? roomCode ?? '');
  const [copiedWhat, setCopiedWhat] = useState<'code' | 'link' | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNameInput(localPlayer.name);
    setSelectedColor(localPlayer.color);
  }, [localPlayer.name, localPlayer.color]);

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
        translateY: [18, 0],
        duration: 420,
        delay: stagger(70),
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

  const handleSolo = () => {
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
    setLocalIdentity(nameInput, selectedColor);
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
      window.setTimeout(() => setCopiedWhat((cur) => (cur === what ? null : cur)), 2000);
    }
  };

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={dict.ui.welcomeTitle}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto overscroll-contain"
      style={{
        background:
          'radial-gradient(circle at 50% 18%, color-mix(in oklab, var(--md-sys-color-primary-container) 52%, var(--md-sys-color-surface)) 0%, var(--md-sys-color-surface) 78%)',
      }}
    >
      <div className="m3-surface-glass rounded-[28px] p-5 sm:p-8 max-w-xl w-full flex flex-col gap-5">
        {/* Top bar: kicker + language */}
        <div className="welcome-stagger flex flex-wrap items-center justify-between gap-2">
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

        {/* Step 1: Solo vs Group */}
        {step === 'choice' ? (
          <>
            <div className="welcome-stagger">
              <h1 className="m3-headline-large m-0">{dict.ui.welcomeTitle}</h1>
              <p className="m3-body-medium opacity-80 mt-1.5 mb-0">{dict.ui.welcomeSubtitle}</p>
            </div>

            <div className="welcome-stagger grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={handleSolo}
                className="m3-surface-card m3-card-interactive p-5 text-start flex flex-col gap-3 cursor-pointer"
              >
                <span
                  className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--md-sys-color-primary-container)',
                    color: 'var(--md-sys-color-on-primary-container)',
                  }}
                >
                  <M3Icon name="person" size={26} />
                </span>
                <div>
                  <h2 className="m3-title-large m-0">{dict.ui.soloTitle}</h2>
                  <p className="m3-body-medium opacity-80 mt-1 mb-0">{dict.ui.soloDesc}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setStep('group')}
                className="m3-surface-card m3-card-interactive p-5 text-start flex flex-col gap-3 cursor-pointer"
                style={{ borderColor: 'var(--md-sys-color-secondary)' }}
              >
                <span
                  className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--md-sys-color-secondary-container)',
                    color: 'var(--md-sys-color-on-secondary-container)',
                  }}
                >
                  <M3Icon name="groups" size={26} />
                </span>
                <div>
                  <h2 className="m3-title-large m-0">{dict.ui.groupTitle}</h2>
                  <p className="m3-body-medium opacity-80 mt-1 mb-0">{dict.ui.groupDesc}</p>
                </div>
              </button>
            </div>
          </>
        ) : null}

        {/* Step 2: Create or Join a Room */}
        {step === 'group' ? (
          <>
            <div className="welcome-stagger flex items-center justify-between gap-2">
              <h1 className="m3-headline-medium m-0">{dict.ui.groupTitle}</h1>
              <M3Button variant="text" onClick={() => setStep('choice')} className="!min-h-[38px]">
                {dict.ui.backBtn}
              </M3Button>
            </div>

            <div className="welcome-stagger grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
              <label className="m3-field">
                <span className="m3-label-large">{dict.ui.nameLabel}</span>
                <input
                  type="text"
                  maxLength={24}
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    setLocalIdentity(e.target.value, selectedColor);
                  }}
                  className="m3-input"
                />
              </label>

              <div className="flex flex-wrap items-center gap-1.5 pb-1">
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
                        setLocalIdentity(nameInput, c.hex);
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
              <M3Button variant="text" onClick={() => setStep('choice')} className="!min-h-[38px]">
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
