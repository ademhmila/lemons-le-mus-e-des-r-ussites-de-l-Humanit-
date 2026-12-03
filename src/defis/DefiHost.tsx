'use client';

import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { DefiPluginProps } from './types';
import { getDefiBySlug } from './registry.generated';
import { getDir, type Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useMuseum } from '@/store/MuseumContext';
import { useSquad } from '@/multiplayer/SquadContext';
import { M3Button } from '@/components/m3/M3Button';
import { M3Icon } from '@/components/m3/M3Icon';

interface ErrorBoundaryProps {
  dict: Dictionary;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class DefiErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="m3-surface-card p-6 max-w-xl mx-auto my-8 text-center">
          <h2 className="m3-headline-medium mb-2">{this.props.dict.defis.errorTitle}</h2>
          <p className="m3-body-large opacity-80 mb-5">{this.props.dict.defis.errorBody}</p>
          <M3Button variant="filled" onClick={() => this.setState({ hasError: false })}>
            {this.props.dict.defis.retry}
          </M3Button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function DefiHost({
  slug,
  locale,
  dict,
}: {
  slug: string;
  locale: Locale;
  dict: Dictionary;
}) {
  const manifest = getDefiBySlug(slug);
  const router = useRouter();
  const { theme, motionPaused } = useMuseum();
  const {
    connectionMode,
    peers,
    localPlayer,
    updateLocalPose,
    sendTacticalPing,
    getDefiBridge,
    connectRoom,
  } = useSquad();

  const [LoadedComp, setLoadedComp] = useState<React.ComponentType<DefiPluginProps> | null>(null);
  const [loadErr, setLoadErr] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const dir = getDir(locale);
  const onReturnToMuseum = () => router.push(`/${locale}`);
  const bridge = useMemo(() => getDefiBridge(slug), [getDefiBridge, slug]);
  const isConnected = connectionMode === 'cloudflare-ws' || connectionMode === 'local-broadcast';

  // Announce active défi to teammates
  useEffect(() => {
    updateLocalPose({ activeDefi: slug });
    return () => updateLocalPose({ activeDefi: null });
  }, [slug, updateLocalPose]);

  // Sync Co-Op squad state to iframe plugins via postMessage
  useEffect(() => {
    if (manifest?.renderMode !== 'iframe' || !iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      {
        type: 'chronos:squad_state',
        slug,
        connected: bridge.connected,
        localPlayer: bridge.localPlayer,
        peers: bridge.peers,
        scores: bridge.scores,
      },
      '*',
    );
  }, [manifest?.renderMode, slug, bridge]);

  // Listen to score submissions from embedded static iframe challenges
  useEffect(() => {
    if (manifest?.renderMode !== 'iframe') return;
    const onMsg = (ev: MessageEvent) => {
      if (!ev.data || typeof ev.data !== 'object') return;
      const msg = ev.data as { type?: string; score?: number; eventType?: string; payload?: Record<string, unknown> };
      if (msg.type === 'chronos:defi_score' && typeof msg.score === 'number') {
        bridge.submitScore(msg.score);
      } else if (msg.type === 'chronos:defi_event' && typeof msg.eventType === 'string') {
        bridge.sendEvent(msg.eventType, msg.payload ?? {});
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [manifest?.renderMode, bridge]);

  useEffect(() => {
    let active = true;
    if (!manifest || manifest.renderMode === 'iframe' || !manifest.loader) return;

    manifest
      .loader()
      .then((mod) => {
        if (active) setLoadedComp(() => mod.default);
      })
      .catch(() => {
        if (active) setLoadErr(true);
      });

    return () => {
      active = false;
    };
  }, [manifest]);

  if (!manifest) {
    return null;
  }

  const title = manifest.title[locale] ?? manifest.title.fr;
  const subtitle = manifest.subtitle[locale] ?? manifest.subtitle.fr;
  const peersHere = peers.filter((p) => p.activeDefi === slug);
  const teamTotal = bridge.scores.reduce((acc, s) => acc + s.score, 0);

  const renderContent = () => {
    if (manifest.renderMode === 'iframe' && manifest.iframeSrc) {
      const separator = manifest.iframeSrc.includes('?') ? '&' : '?';
      const src = `${manifest.iframeSrc}${separator}locale=${locale}&theme=${theme}`;
      return (
        <div
          className="w-full h-[calc(100dvh-190px)] rounded-3xl overflow-hidden border"
          style={{ borderColor: 'var(--md-sys-color-outline-variant)' }}
        >
          <iframe
            ref={iframeRef}
            src={src}
            title={title}
            className="w-full h-full border-0"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        </div>
      );
    }

    if (loadErr) {
      return (
        <div className="m3-surface-card p-6 max-w-xl mx-auto">
          <p className="m3-body-large">{dict.defis.errorTitle}</p>
        </div>
      );
    }

    if (!LoadedComp) {
      return (
        <div className="flex items-center justify-center p-12">
          <progress aria-label={title} />
        </div>
      );
    }

    return (
      <LoadedComp
        locale={locale}
        dir={dir}
        theme={theme}
        reducedMotion={motionPaused}
        onReturnToMuseum={onReturnToMuseum}
        multiplayer={bridge}
      />
    );
  };

  if (manifest.renderMode === 'fullscreen') {
    return (
      <DefiErrorBoundary dict={dict}>
        <div className="relative min-h-dvh">
          <div className="fixed top-4 start-4 z-50">
            <M3Button variant="extended-fab" icon="museum" onClick={onReturnToMuseum}>
              {dict.defis.backToMuseum}
            </M3Button>
          </div>
          {renderContent()}
        </div>
      </DefiErrorBoundary>
    );
  }

  return (
    <DefiErrorBoundary dict={dict}>
      <div className="m3-subpage-wrap max-w-6xl mx-auto px-4 sm:px-8 py-6 pb-16">
        <header
          className="m3-surface-card p-5 mb-4 flex flex-wrap items-center justify-between gap-4"
          style={{ borderInlineStart: `6px solid ${manifest.portalColor}` }}
        >
          <div className="flex items-center gap-4">
            <span
              className="flex items-center justify-center w-12 h-12 rounded-2xl"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                color: manifest.portalColor,
              }}
            >
              <M3Icon name={manifest.icon} size={26} />
            </span>
            <div>
              <p className="m3-label-medium opacity-75">
                {dict.defis.slotLabel} #{manifest.slot}
                {manifest.sponsor ? ` • ${manifest.sponsor}` : ''}
              </p>
              <h1 className="m3-headline-medium m-0">{title}</h1>
              <p className="m3-body-medium opacity-80 m-0">{subtitle}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <M3Button
              variant="outlined"
              icon="extension"
              onClick={() => router.push(`/${locale}/defis`)}
            >
              {dict.defis.backToHub}
            </M3Button>
            <M3Button variant="filled" icon="museum" onClick={onReturnToMuseum}>
              {dict.defis.backToMuseum}
            </M3Button>
          </div>
        </header>

        {/* Universal Co-Op Squad Bar across all 5 Défi Portals */}
        <section
          aria-label={dict.squad.defiSquadTitle}
          className="m3-surface-glass rounded-2xl px-4 py-3 mb-6 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <M3Icon name="groups" size={20} />
            <span className="m3-label-large">{dict.squad.defiSquadTitle}:</span>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full m3-label-medium"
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
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full m3-label-medium"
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

          <div className="flex flex-wrap items-center gap-2">
            {teamTotal > 0 ? (
              <span
                className="px-3 py-1 rounded-full m3-label-large"
                style={{
                  backgroundColor: 'var(--md-sys-color-tertiary-container)',
                  color: 'var(--md-sys-color-on-tertiary-container)',
                }}
              >
                {dict.squad.teamTotalLabel}: {teamTotal.toLocaleString()}
              </span>
            ) : null}

            {isConnected ? (
              <M3Button
                variant="tonal"
                icon="radar"
                onClick={() => sendTacticalPing('join_defi', { portalSlug: slug, x: 0, z: 4.5 })}
                className="!min-h-[36px] !px-3.5"
              >
                {dict.squad.inviteSquadBtn}
              </M3Button>
            ) : (
              <M3Button
                variant="tonal"
                icon="groups"
                onClick={() => connectRoom('PUBLIC')}
                className="!min-h-[36px] !px-3.5"
              >
                {dict.squad.publicLobbyBtn}
              </M3Button>
            )}
          </div>
        </section>

        {renderContent()}
      </div>
    </DefiErrorBoundary>
  );
}
