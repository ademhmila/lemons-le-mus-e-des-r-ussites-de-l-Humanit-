'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ArcadeSlotConfig } from '@/arcade/types';
import { buildIframeUrl, clearArcadeSlot, registerArcadeSlot } from '@/arcade/registry';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useMuseum } from '@/store/MuseumContext';
import { useSquad } from '@/multiplayer/SquadContext';
import { M3Button } from '@/components/m3/M3Button';
import { M3Icon } from '@/components/m3/M3Icon';

interface ArcadeCabinetScreenProps {
  slots: ArcadeSlotConfig[];
  activeSlot: ArcadeSlotConfig;
  locale: Locale;
  dict: Dictionary;
  onSelectSlot: (slug: string) => void;
  onSlotsUpdated: (nextSlots: ArcadeSlotConfig[]) => void;
  onExit: () => void;
  exitLabel: string;
}

const COPY: Record<
  Locale,
  {
    connectTitle: string;
    connectHint: string;
    urlLabel: string;
    urlPlaceholder: string;
    titleLabel: string;
    titlePlaceholder: string;
    connectBtn: string;
    savingBtn: string;
    disconnectBtn: string;
    configureBtn: string;
    playBtn: string;
    openExternal: string;
    invalidUrl: string;
    connectedOk: string;
    controlsLabel: string;
    leaderboardTitle: string;
    noScoresYet: string;
    cabinetsLabel: string;
  }
> = {
  fr: {
    connectTitle: 'Insérer une cartouche — Connecter une URL Vercel',
    connectHint:
      'Collez le lien Vercel de votre coéquipier. Le musée lit automatiquement /chronos-arcade.json si présent.',
    urlLabel: 'URL du projet Vercel',
    urlPlaceholder: 'https://mon-jeu.vercel.app',
    titleLabel: 'Nom affiché (optionnel)',
    titlePlaceholder: 'Auto-détecté depuis chronos-arcade.json',
    connectBtn: 'Connecter & Lancer',
    savingBtn: 'Connexion...',
    disconnectBtn: 'Débrancher',
    configureBtn: 'URL Vercel',
    playBtn: 'Écran CRT',
    openExternal: 'Nouvel onglet',
    invalidUrl: 'Veuillez saisir une URL http(s) valide.',
    connectedOk: 'Borne Atari connectée en direct !',
    controlsLabel: 'Commandes',
    leaderboardTitle: 'Classement Escouade',
    noScoresYet: 'Aucun score enregistré pour cette borne.',
    cabinetsLabel: 'Bornes 1–5',
  },
  en: {
    connectTitle: 'Insert Cartridge — Link a Vercel URL',
    connectHint:
      'Paste a teammate’s Vercel link. The cabinet auto-reads /chronos-arcade.json when present.',
    urlLabel: 'Vercel Project URL',
    urlPlaceholder: 'https://my-game.vercel.app',
    titleLabel: 'Display Name (optional)',
    titlePlaceholder: 'Auto-detected from chronos-arcade.json',
    connectBtn: 'Connect & Play',
    savingBtn: 'Linking...',
    disconnectBtn: 'Unplug',
    configureBtn: 'Vercel URL',
    playBtn: 'CRT Screen',
    openExternal: 'New Tab',
    invalidUrl: 'Please enter a valid http(s) URL.',
    connectedOk: 'Atari cabinet linked live!',
    controlsLabel: 'Controls',
    leaderboardTitle: 'Squad Leaderboard',
    noScoresYet: 'No squad scores submitted yet.',
    cabinetsLabel: 'Cabinets 1–5',
  },
  ar: {
    connectTitle: 'أدخل الشريط — اربط رابط Vercel مباشر',
    connectHint:
      'ألصق رابط مشروع زميلك على Vercel. يقرأ الجهاز ملف /chronos-arcade.json تلقائياً إذا وُجد.',
    urlLabel: 'رابط مشروع Vercel',
    urlPlaceholder: 'https://my-game.vercel.app',
    titleLabel: 'الاسم الظاهر (اختياري)',
    titlePlaceholder: 'يُقرأ تلقائياً من chronos-arcade.json',
    connectBtn: 'ربط وتشغيل',
    savingBtn: 'جارٍ الربط...',
    disconnectBtn: 'فصل الرابط',
    configureBtn: 'رابط Vercel',
    playBtn: 'شاشة CRT',
    openExternal: 'فتح خارجياً',
    invalidUrl: 'الرجاء إدخال رابط http(s) صحيح.',
    connectedOk: 'تم ربط جهاز أتاري بنجاح!',
    controlsLabel: 'التحكم',
    leaderboardTitle: 'ترتيب الفريق',
    noScoresYet: 'لا توجد نقاط مسجلة بعد لهذا الجهاز.',
    cabinetsLabel: 'الأجهزة 1–5',
  },
};

export function ArcadeCabinetScreen({
  slots,
  activeSlot,
  locale,
  dict,
  onSelectSlot,
  onSlotsUpdated,
  onExit,
  exitLabel,
}: ArcadeCabinetScreenProps) {
  const { theme } = useMuseum();
  const {
    connectionMode,
    peers,
    localPlayer,
    updateLocalPose,
    sendTacticalPing,
    getDefiBridge,
    connectRoom,
  } = useSquad();

  const copy = COPY[locale];
  const urlInputId = useId();
  const titleInputId = useId();
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const [editMode, setEditMode] = useState(!activeSlot.vercelUrl);
  const [urlInput, setUrlInput] = useState(activeSlot.vercelUrl ?? '');
  const [titleInput, setTitleInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [cinemaMode, setCinemaMode] = useState(false);

  useEffect(() => {
    setUrlInput(activeSlot.vercelUrl ?? '');
    setEditMode(!activeSlot.vercelUrl);
    setFeedback(null);
    setTitleInput('');
  }, [activeSlot.slug, activeSlot.vercelUrl]);

  const bridge = useMemo(() => getDefiBridge(activeSlot.slug), [getDefiBridge, activeSlot.slug]);
  const isConnected = connectionMode === 'cloudflare-ws' || connectionMode === 'local-broadcast';
  const iframeUrl = useMemo(
    () => buildIframeUrl(activeSlot, locale, theme),
    [activeSlot, locale, theme],
  );

  // Announce active Atari cabinet to teammates
  useEffect(() => {
    updateLocalPose({ activeDefi: activeSlot.slug });
    return () => updateLocalPose({ activeDefi: null });
  }, [activeSlot.slug, updateLocalPose]);

  const pushSquadStateToIframe = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      {
        type: 'chronos:squad_state',
        slug: activeSlot.slug,
        connected: bridge.connected,
        locale,
        theme,
        localPlayer: bridge.localPlayer,
        peers: bridge.peers,
        scores: bridge.scores,
      },
      '*',
    );
  }, [activeSlot.slug, bridge, locale, theme]);

  useEffect(() => {
    if (!editMode && iframeUrl) {
      pushSquadStateToIframe();
    }
  }, [editMode, iframeUrl, pushSquadStateToIframe]);

  // Listen to postMessage events from the embedded Vercel game
  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (!ev.data || typeof ev.data !== 'object') return;
      const msg = ev.data as {
        type?: string;
        score?: number;
        eventType?: string;
        payload?: Record<string, unknown>;
      };
      if (msg.type === 'chronos:defi_score' && typeof msg.score === 'number') {
        bridge.submitScore(msg.score);
      } else if (msg.type === 'chronos:defi_event' && typeof msg.eventType === 'string') {
        bridge.sendEvent(msg.eventType, msg.payload ?? {});
      } else if (
        msg.type === 'chronos:arcade_exit' ||
        msg.type === 'chronos:open_tour' ||
        msg.type === 'chronos:open_exhibit'
      ) {
        onExit();
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [bridge, onExit]);

  const handleSaveUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const trimmedTitle = titleInput.trim();
    const res = await registerArcadeSlot({
      slot: activeSlot.slot,
      vercelUrl: urlInput,
      ...(trimmedTitle
        ? { title: { fr: trimmedTitle, en: trimmedTitle, ar: trimmedTitle } }
        : {}),
    });
    setSaving(false);
    if (!res.ok) {
      setFeedback(copy.invalidUrl);
      return;
    }
    onSlotsUpdated(res.slots);
    setEditMode(false);
    setFeedback(copy.connectedOk);
  };

  const handleClear = async () => {
    setSaving(true);
    const next = await clearArcadeSlot(activeSlot.slot);
    setSaving(false);
    onSlotsUpdated(next);
    setUrlInput('');
    setEditMode(true);
  };

  const peersHere = peers.filter((p) => p.activeDefi === activeSlot.slug);
  const title = activeSlot.title[locale] ?? activeSlot.title.fr;

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Top Atari Cabinet Header — strictly single-row so CRT gets max height */}
      <header
        className="flex flex-nowrap items-center justify-between gap-2 px-2.5 sm:px-4 h-12 sm:h-14 shrink-0 overflow-hidden"
        style={{
          borderBottom: `2px solid ${activeSlot.accentColor}`,
          backgroundColor: 'var(--md-sys-color-surface-container-high)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
          <span
            className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl shrink-0"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-highest)',
              color: activeSlot.accentColor,
            }}
          >
            <M3Icon name={activeSlot.icon} size={19} />
          </span>
          <div className="min-w-0 flex-1 flex items-center gap-2 overflow-hidden">
            <span className="m3-label-medium opacity-80 whitespace-nowrap shrink-0">
              #{activeSlot.slot}
            </span>
            <h2 className="m3-title-medium m-0 truncate whitespace-nowrap min-w-0">{title}</h2>
            <span
              className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0"
              style={{
                backgroundColor:
                  activeSlot.status === 'online'
                    ? 'var(--md-sys-color-secondary-container)'
                    : 'var(--md-sys-color-surface-container-highest)',
                color:
                  activeSlot.status === 'online'
                    ? 'var(--md-sys-color-on-secondary-container)'
                    : 'var(--md-sys-color-on-surface-variant)',
              }}
            >
              {activeSlot.status === 'online' ? dict.defis.statusActive : dict.defis.statusPlaceholder}
            </span>
          </div>
        </div>

        <div className="flex flex-nowrap items-center gap-1.5 shrink-0">
          {!editMode && iframeUrl ? (
            <M3Button
              variant={cinemaMode ? 'filled' : 'outlined'}
              icon="center_focus"
              aria-label="Full CRT"
              onClick={() => setCinemaMode((v) => !v)}
              className="!min-h-[34px] !min-w-[34px] !px-2"
            />
          ) : null}

          <M3Button
            variant={editMode ? 'filled' : 'tonal'}
            icon={editMode && iframeUrl ? 'sports_esports' : 'link'}
            aria-label={editMode && iframeUrl ? copy.playBtn : copy.configureBtn}
            onClick={() => {
              if (editMode && iframeUrl) setEditMode(false);
              else setEditMode(true);
            }}
            className="!min-h-[34px] !min-w-[34px] !px-2 lg:!px-3"
          >
            <span className="hidden lg:inline">
              {editMode && iframeUrl ? copy.playBtn : copy.configureBtn}
            </span>
          </M3Button>

          {iframeUrl ? (
            <a
              href={iframeUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={copy.openExternal}
              className="m3-btn m3-btn--outlined m3-label-medium no-underline !min-h-[34px] !min-w-[34px] !px-2 xl:!px-3 hidden sm:inline-flex"
            >
              <M3Icon name="open_in_new" size={18} />
              <span className="hidden xl:inline">{copy.openExternal}</span>
            </a>
          ) : null}

          {isConnected ? (
            <M3Button
              variant="tonal"
              icon="radar"
              aria-label={dict.squad.inviteSquadBtn}
              onClick={() => sendTacticalPing('join_defi', { portalSlug: activeSlot.slug, x: 0, z: 4.5 })}
              className="!min-h-[34px] !min-w-[34px] !px-2 xl:!px-3"
            >
              <span className="hidden xl:inline">{dict.squad.inviteSquadBtn}</span>
            </M3Button>
          ) : (
            <M3Button
              variant="tonal"
              icon="groups"
              aria-label={dict.squad.publicLobbyBtn}
              onClick={() => connectRoom('PUBLIC')}
              className="!min-h-[34px] !min-w-[34px] !px-2 xl:!px-3"
            >
              <span className="hidden xl:inline">{dict.squad.publicLobbyBtn}</span>
            </M3Button>
          )}

          <M3Button
            variant="filled"
            icon="close"
            onClick={onExit}
            aria-label={exitLabel}
            className="!min-h-[34px] !min-w-[34px] !px-2 lg:!px-3"
          >
            <span className="hidden lg:inline">{exitLabel}</span>
          </M3Button>
        </div>
      </header>

      {/* Main Responsive Cabinet Body */}
      <div
        className={`flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden ${
          cinemaMode ? 'p-0 gap-0' : 'p-1.5 sm:p-3 gap-2 sm:gap-3'
        }`}
      >
        {/* CRT Game Screen / Cartridge Configurator */}
        <div
          className={`flex-1 min-h-0 min-w-0 overflow-hidden flex flex-col relative ${
            cinemaMode ? 'rounded-none border-0' : 'rounded-xl sm:rounded-2xl'
          }`}
          style={{
            border: cinemaMode ? 'none' : `2px solid ${activeSlot.accentColor}`,
            backgroundColor: '#070b16',
            boxShadow: cinemaMode
              ? 'none'
              : `0 0 24px color-mix(in srgb, ${activeSlot.accentColor} 24%, transparent)`,
          }}
        >
          {!editMode && iframeUrl ? (
            <iframe
              key={activeSlot.slug}
              ref={iframeRef}
              src={iframeUrl}
              title={title}
              onLoad={pushSquadStateToIframe}
              className="block w-full h-full flex-1 min-h-0 border-0 bg-black"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock allow-modals"
              allow="fullscreen; gamepad; autoplay; clipboard-write"
            />
          ) : (
            <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex items-center justify-center">
              <form
                onSubmit={handleSaveUrl}
                className="m3-surface-card w-full max-w-lg p-5 sm:p-6 flex flex-col gap-4"
              >
                <div className="flex items-center gap-3">
                  <M3Icon name="sports_esports" size={28} />
                  <div>
                    <h3 className="m3-title-large m-0">{copy.connectTitle}</h3>
                    <p className="m3-body-medium opacity-80 m-0 mt-1">{copy.connectHint}</p>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor={urlInputId} className="m3-label-large">
                    {copy.urlLabel}
                  </label>
                  <input
                    id={urlInputId}
                    type="url"
                    dir="ltr"
                    required
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder={copy.urlPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent m3-body-large"
                    style={{ borderColor: 'var(--md-sys-color-outline)' }}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor={titleInputId} className="m3-label-large">
                    {copy.titleLabel}
                  </label>
                  <input
                    id={titleInputId}
                    type="text"
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    placeholder={copy.titlePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent m3-body-large"
                    style={{ borderColor: 'var(--md-sys-color-outline)' }}
                  />
                </div>

                {feedback ? (
                  <p className="m3-body-medium m-0" style={{ color: activeSlot.accentColor }}>
                    {feedback}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <M3Button type="submit" variant="filled" icon="play" disabled={saving}>
                    {saving ? copy.savingBtn : copy.connectBtn}
                  </M3Button>
                  {activeSlot.vercelUrl ? (
                    <M3Button
                      type="button"
                      variant="outlined"
                      icon="close"
                      disabled={saving}
                      onClick={handleClear}
                    >
                      {copy.disconnectBtn}
                    </M3Button>
                  ) : null}
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Side / Bottom Co-Op Squad + Cabinet Switcher (hidden in Cinema Mode) */}
        {!cinemaMode ? (
          <aside
            className="m3-atari-hide-short lg:w-72 shrink-0 flex flex-row lg:flex-col items-center lg:items-stretch gap-2 overflow-x-auto lg:overflow-y-auto px-2.5 py-1.5 sm:p-3 rounded-xl sm:rounded-2xl"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container)',
              border: '1px solid var(--md-sys-color-outline-variant)',
            }}
          >
          {/* Quick 1..5 Atari Cabinet Switcher */}
          <div className="shrink-0">
            <p className="m3-label-medium opacity-75 m-0 mb-1.5 hidden lg:block">
              {copy.cabinetsLabel}
            </p>
            <div className="flex flex-row lg:flex-wrap gap-1.5">
              {slots.map((s) => {
                const isCurrent = s.slug === activeSlot.slug;
                return (
                  <button
                    key={s.slug}
                    type="button"
                    onClick={() => onSelectSlot(s.slug)}
                    className="px-2.5 py-1.5 rounded-xl m3-label-medium cursor-pointer border transition-colors shrink-0"
                    style={{
                      borderColor: isCurrent ? s.accentColor : 'var(--md-sys-color-outline-variant)',
                      backgroundColor: isCurrent
                        ? 'var(--md-sys-color-primary-container)'
                        : 'var(--md-sys-color-surface-container-highest)',
                      color: isCurrent
                        ? 'var(--md-sys-color-on-primary-container)'
                        : 'var(--md-sys-color-on-surface)',
                    }}
                  >
                    #{s.slot} {s.status === 'online' ? '●' : '○'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Squad Presence at this Cabinet */}
          <div className="shrink-0 flex items-center lg:items-start lg:flex-col gap-1.5">
            <p className="m3-label-medium opacity-75 m-0 hidden lg:block">
              {dict.squad.defiSquadTitle}
            </p>
            <div className="flex flex-row lg:flex-wrap gap-1.5">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full m3-label-medium shrink-0"
                style={{
                  backgroundColor: 'var(--md-sys-color-primary-container)',
                  color: 'var(--md-sys-color-on-primary-container)',
                }}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: localPlayer.color }} />
                {localPlayer.name}
              </span>
              {peersHere.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full m3-label-medium shrink-0"
                  style={{
                    backgroundColor: 'var(--md-sys-color-secondary-container)',
                    color: 'var(--md-sys-color-on-secondary-container)',
                  }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                  {p.name}
                </span>
              ))}
            </div>
          </div>

          {/* Live Squad Leaderboard */}
          <div className="hidden lg:flex flex-col gap-1.5 flex-1 min-h-0">
            <p className="m3-label-medium opacity-75 m-0">{copy.leaderboardTitle}</p>
            {bridge.scores.length === 0 ? (
              <p className="m3-body-medium opacity-70 m-0">{copy.noScoresYet}</p>
            ) : (
              <ul className="list-none m-0 p-0 flex flex-col gap-1.5">
                {bridge.scores.map((entry, idx) => (
                  <li
                    key={entry.playerId}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-xl"
                    style={{ backgroundColor: 'var(--md-sys-color-surface-container-highest)' }}
                  >
                    <span className="flex items-center gap-2 m3-body-medium truncate">
                      <span>#{idx + 1}</span>
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                      <span className="truncate">{entry.name}</span>
                    </span>
                    <strong className="m3-label-large">{entry.score.toLocaleString()}</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Controls hint */}
          <div className="hidden lg:block pt-2" style={{ borderTop: '1px solid var(--md-sys-color-outline-variant)' }}>
            <p className="m3-label-medium opacity-75 m-0">{copy.controlsLabel}</p>
            <p className="m3-body-medium m-0 mt-0.5">{activeSlot.controlsHint}</p>
          </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
