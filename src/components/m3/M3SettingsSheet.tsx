'use client';

import React, { useEffect, useState } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import { useMuseum, type FontScale, type QualityTier } from '@/store/MuseumContext';
import { soundEngine } from '@/engine/SoundEngine';
import { LocaleSwitcher } from '@/components/common/LocaleSwitcher';
import { M3SideSheet } from './M3SideSheet';
import { M3Chip } from './M3Chip';
import { useAppShell } from './AppShellContext';

const SOUND_KEY = 'chronos2046_sound';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 py-3" style={{ borderBottom: '1px solid var(--md-sys-color-outline-variant)' }}>
      <h2 className="m3-title-medium m-0" style={{ color: 'var(--md-sys-color-primary)' }}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="m3-label-medium m-0 opacity-80">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/**
 * Single "Settings" place grouping language, sound, display, accessibility and controls.
 * Responsive M3 side sheet (inline-end) on tablet/desktop, bottom sheet on phones.
 */
export function M3SettingsSheet({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { settingsOpen, closeSettings } = useAppShell();
  const {
    theme,
    setTheme,
    highContrast,
    setHighContrast,
    fontScale,
    setFontScale,
    dyslexiaMode,
    setDyslexiaMode,
    motionPaused,
    setMotionPaused,
    viewMode,
    setViewMode,
    quality,
    setQuality,
    timeWarpYear,
    setTimeWarpYear,
    doorMode,
    setDoorMode,
    swapTouchControls,
    setSwapTouchControls,
  } = useMuseum();
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SOUND_KEY);
      if (saved === '0') {
        soundEngine.setEnabled(false);
        setSoundOn(false);
        return;
      }
    } catch {
      // Ignore
    }
    setSoundOn(soundEngine.isEnabled());
  }, []);

  const toggleSound = (next: boolean) => {
    setSoundOn(next);
    soundEngine.setEnabled(next);
    if (next) soundEngine.playClick();
    try {
      localStorage.setItem(SOUND_KEY, next ? '1' : '0');
    } catch {
      // Ignore
    }
  };

  return (
    <M3SideSheet open={settingsOpen} onClose={closeSettings} title={dict.ui.settingsTitle} closeLabel={dict.a11y.close}>
      <div className="flex flex-col">
        <Section title={dict.ui.sectionLanguage}>
          <LocaleSwitcher currentLocale={locale} />
        </Section>

        <Section title={dict.ui.sectionSound}>
          <div className="flex flex-wrap gap-2">
            <M3Chip
              label={dict.ui.soundToggle}
              icon={soundOn ? 'volume' : 'volume_off'}
              selected={soundOn}
              onClick={() => toggleSound(!soundOn)}
            />
          </div>
        </Section>

        <Section title={dict.ui.sectionDisplay}>
          <Row label={dict.a11y.viewModeLabel}>
            <M3Chip label={dict.hud.mode3d} icon="cube" selected={viewMode === '3d'} onClick={() => setViewMode('3d')} />
            <M3Chip label={dict.hud.mode2d} icon="grid" selected={viewMode === '2d'} onClick={() => setViewMode('2d')} />
          </Row>
          <Row label={dict.a11y.themeLabel}>
            <M3Chip label={dict.a11y.themeDark} icon="moon" selected={theme === 'dark'} onClick={() => setTheme('dark')} />
            <M3Chip label={dict.a11y.themeLight} icon="sun" selected={theme === 'light'} onClick={() => setTheme('light')} />
          </Row>
          <Row label={dict.a11y.qualityLabel}>
            {(['high', 'balanced', 'eco'] as QualityTier[]).map((q) => (
              <M3Chip
                key={q}
                label={q === 'high' ? dict.a11y.qualityHigh : q === 'balanced' ? dict.a11y.qualityBalanced : dict.a11y.qualityEco}
                selected={quality === q}
                onClick={() => setQuality(q)}
              />
            ))}
          </Row>
          <Row label={`${dict.hud.timeWarp}: 2006 – ${timeWarpYear}`}>
            <input
              type="range"
              min={2006}
              max={2046}
              step={1}
              value={timeWarpYear}
              aria-label={`${dict.hud.timeWarp} (2006–2046)`}
              onChange={(e) => setTimeWarpYear(Number(e.target.value))}
              className="w-full accent-[var(--md-sys-color-primary)] cursor-pointer"
            />
            {[2006, 2026, 2038, 2046].map((yr) => (
              <M3Chip
                key={yr}
                label={String(yr)}
                selected={timeWarpYear === yr}
                onClick={() => setTimeWarpYear(yr)}
              />
            ))}
          </Row>
        </Section>

        <Section title={dict.ui.sectionAccessibility}>
          <Row label={dict.a11y.contrastLabel}>
            <M3Chip label={dict.a11y.contrastStandard} selected={!highContrast} onClick={() => setHighContrast(false)} />
            <M3Chip label={dict.a11y.contrastHigh} icon="contrast" selected={highContrast} onClick={() => setHighContrast(true)} />
          </Row>
          <Row label={dict.a11y.fontSizeLabel}>
            {([1, 1.15, 1.3] as FontScale[]).map((s) => (
              <M3Chip key={s} label={`${Math.round(s * 100)}%`} selected={fontScale === s} onClick={() => setFontScale(s)} />
            ))}
          </Row>
          <div className="flex flex-wrap gap-2">
            <M3Chip label={dict.a11y.dyslexiaLabel} selected={dyslexiaMode} onClick={() => setDyslexiaMode(!dyslexiaMode)} />
            <M3Chip
              label={`${dict.a11y.motionLabel}: ${motionPaused ? dict.a11y.motionPaused : dict.a11y.motionRunning}`}
              icon={motionPaused ? 'play' : 'pause'}
              selected={motionPaused}
              onClick={() => setMotionPaused(!motionPaused)}
            />
          </div>
        </Section>

        <section className="flex flex-col gap-2.5 pt-3">
          <h2 className="m3-title-medium m-0" style={{ color: 'var(--md-sys-color-primary)' }}>
            {dict.ui.sectionControls}
          </h2>
          <Row label={dict.ui.doorModeLabel}>
            <M3Chip
              label={dict.ui.doorModeAuto}
              icon="login"
              selected={doorMode === 'auto'}
              onClick={() => setDoorMode('auto')}
            />
            <M3Chip
              label={dict.ui.doorModeButton}
              icon="touch_app"
              selected={doorMode === 'button'}
              onClick={() => setDoorMode('button')}
            />
          </Row>
          <Row label={dict.a11y.touchLayoutLabel}>
            <M3Chip
              label={dict.a11y.touchSwapHands}
              icon="gamepad"
              selected={swapTouchControls}
              onClick={() => setSwapTouchControls(!swapTouchControls)}
            />
          </Row>
          <ul className="m-0 ps-5 flex flex-col gap-1 m3-body-medium opacity-85">
            <li>{dict.controls.moveHint}</li>
            <li>{dict.controls.lookHint}</li>
            <li>{dict.controls.jumpHint}</li>
            <li>{dict.controls.interactHint}</li>
            <li>{dict.controls.tourHint}</li>
            <li>{dict.controls.mapHint}</li>
            <li>{dict.hud.tapFloorHint}</li>
          </ul>
        </section>
      </div>
    </M3SideSheet>
  );
}
