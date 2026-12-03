'use client';

import React, { useEffect, useId, useRef } from 'react';
import { useMuseum, type FontScale, type QualityTier } from '@/store/MuseumContext';
import type { Dictionary } from '@/i18n/types';
import { M3Button } from './M3Button';
import { M3Chip } from './M3Chip';

interface M3AccessibilityMenuProps {
  open: boolean;
  onClose: () => void;
  dict: Dictionary;
}

/**
 * Non-modal floating panel using native <dialog popover="manual">
 * so visitors can adjust contrast, font scale, motion, and 2D/3D mode live.
 */
export function M3AccessibilityMenu({ open, onClose, dict }: M3AccessibilityMenuProps) {
  const panelRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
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
    swapTouchControls,
    setSwapTouchControls,
  } = useMuseum();

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;

    const hasPopover = 'showPopover' in HTMLElement.prototype;
    try {
      if (hasPopover) {
        const isOpen = el.matches(':popover-open');
        if (open && !isOpen) {
          (el as unknown as { showPopover: () => void }).showPopover();
        } else if (!open && isOpen) {
          (el as unknown as { hidePopover: () => void }).hidePopover();
        }
      } else {
        if (open && !el.open) el.show();
        else if (!open && el.open) el.close();
      }
    } catch {
      if (open && !el.open) el.show();
      else if (!open && el.open) el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={panelRef}
      id="a11y-panel"
      {...({ popover: 'manual' } as Record<string, string>)}
      aria-labelledby={titleId}
      className="m3-popover-panel"
    >
      <div className="flex items-center justify-between gap-2 pb-3 mb-3" style={{ borderBottom: '1px solid var(--md-sys-color-outline-variant)' }}>
        <h2 id={titleId} className="m3-title-medium m-0">
          {dict.a11y.title}
        </h2>
        <M3Button
          variant="icon"
          icon="close"
          aria-label={dict.a11y.close}
          onClick={onClose}
        />
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <p className="m3-label-medium mb-2 opacity-80">{dict.a11y.themeLabel}</p>
          <div className="flex flex-wrap gap-2">
            <M3Chip
              label={dict.a11y.themeDark}
              icon="moon"
              selected={theme === 'dark'}
              onClick={() => setTheme('dark')}
            />
            <M3Chip
              label={dict.a11y.themeLight}
              icon="sun"
              selected={theme === 'light'}
              onClick={() => setTheme('light')}
            />
          </div>
        </div>

        <div>
          <p className="m3-label-medium mb-2 opacity-80">{dict.a11y.contrastLabel}</p>
          <div className="flex flex-wrap gap-2">
            <M3Chip
              label={dict.a11y.contrastStandard}
              selected={!highContrast}
              onClick={() => setHighContrast(false)}
            />
            <M3Chip
              label={dict.a11y.contrastHigh}
              icon="contrast"
              selected={highContrast}
              onClick={() => setHighContrast(true)}
            />
          </div>
        </div>

        <div>
          <p className="m3-label-medium mb-2 opacity-80">{dict.a11y.fontSizeLabel}</p>
          <div className="flex flex-wrap gap-2">
            {([1, 1.15, 1.3] as FontScale[]).map((s) => (
              <M3Chip
                key={s}
                label={`${Math.round(s * 100)}%`}
                selected={fontScale === s}
                onClick={() => setFontScale(s)}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <M3Chip
            label={dict.a11y.dyslexiaLabel}
            selected={dyslexiaMode}
            onClick={() => setDyslexiaMode(!dyslexiaMode)}
          />
          <M3Chip
            label={`${dict.a11y.motionLabel}: ${motionPaused ? dict.a11y.motionPaused : dict.a11y.motionRunning}`}
            icon={motionPaused ? 'play' : 'pause'}
            selected={motionPaused}
            onClick={() => setMotionPaused(!motionPaused)}
          />
        </div>

        <div>
          <p className="m3-label-medium mb-2 opacity-80">{dict.a11y.viewModeLabel}</p>
          <div className="flex flex-wrap gap-2">
            <M3Chip
              label={dict.hud.mode3d}
              icon="cube"
              selected={viewMode === '3d'}
              onClick={() => setViewMode('3d')}
            />
            <M3Chip
              label={dict.hud.mode2d}
              icon="grid"
              selected={viewMode === '2d'}
              onClick={() => setViewMode('2d')}
            />
          </div>
        </div>

        <div>
          <p className="m3-label-medium mb-2 opacity-80">{dict.a11y.qualityLabel}</p>
          <div className="flex flex-wrap gap-2">
            {(['high', 'balanced', 'eco'] as QualityTier[]).map((q) => (
              <M3Chip
                key={q}
                label={
                  q === 'high'
                    ? dict.a11y.qualityHigh
                    : q === 'balanced'
                      ? dict.a11y.qualityBalanced
                      : dict.a11y.qualityEco
                }
                selected={quality === q}
                onClick={() => setQuality(q)}
              />
            ))}
          </div>
        </div>

        <div>
          <p className="m3-label-medium mb-2 opacity-80">{dict.a11y.touchLayoutLabel}</p>
          <M3Chip
            label={dict.a11y.touchSwapHands}
            icon="gamepad"
            selected={swapTouchControls}
            onClick={() => setSwapTouchControls(!swapTouchControls)}
          />
        </div>
      </div>
    </dialog>
  );
}
