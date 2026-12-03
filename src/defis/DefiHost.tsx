'use client';

import React, { Component, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { DefiPluginProps } from './types';
import { getDefiBySlug } from './registry.generated';
import { getDir, type Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useMuseum } from '@/store/MuseumContext';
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
          <M3Button
            variant="filled"
            onClick={() => this.setState({ hasError: false })}
          >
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
  const [LoadedComp, setLoadedComp] = useState<React.ComponentType<DefiPluginProps> | null>(null);
  const [loadErr, setLoadErr] = useState(false);

  const dir = getDir(locale);
  const onReturnToMuseum = () => router.push(`/${locale}`);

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

  const renderContent = () => {
    if (manifest.renderMode === 'iframe' && manifest.iframeSrc) {
      const separator = manifest.iframeSrc.includes('?') ? '&' : '?';
      const src = `${manifest.iframeSrc}${separator}locale=${locale}&theme=${theme}`;
      return (
        <div className="w-full h-[calc(100dvh-140px)] rounded-3xl overflow-hidden border" style={{ borderColor: 'var(--md-sys-color-outline-variant)' }}>
          <iframe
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
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6">
        <header
          className="m3-surface-card p-5 mb-6 flex flex-wrap items-center justify-between gap-4"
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
        {renderContent()}
      </div>
    </DefiErrorBoundary>
  );
}
