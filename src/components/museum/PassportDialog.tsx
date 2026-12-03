'use client';

import React, { useId, useState } from 'react';
import type { Dictionary } from '@/i18n/types';
import { FUTURE_EXHIBITS } from '@/data/exhibits';
import { M3Dialog } from '@/components/m3/M3Dialog';
import { M3Button } from '@/components/m3/M3Button';
import { soundEngine } from '@/engine/SoundEngine';

export function PassportDialog({
  open,
  dict,
  restoredCount,
  ephemeralCount,
  onCapture3DPhoto,
  onClose,
}: {
  open: boolean;
  dict: Dictionary;
  restoredCount: number;
  ephemeralCount: number;
  onCapture3DPhoto: () => string | null;
  onClose: () => void;
}) {
  const [name, setName] = useState('Nuitudiant 2026');
  const nameId = useId();

  const downloadPassportPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1200, 630);
    grad.addColorStop(0, '#090e20');
    grad.addColorStop(1, '#1d2b64');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, 1152, 582);

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('CHRONOS 2046 • #nuitinfo', 64, 96);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(name.trim() || 'Nuitudiant 2026', 64, 210, 1060);

    ctx.fillStyle = '#53dbc9';
    ctx.font = 'bold 36px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `${dict.passport.statsRestored}: ${restoredCount}/${FUTURE_EXHIBITS.length}   •   ${dict.passport.statsEphemeral}: ${ephemeralCount}`,
      64,
      320,
      1060,
    );

    ctx.fillStyle = '#bac6ff';
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(dict.passport.stampText, 64, 480, 1060);

    ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
    ctx.beginPath();
    ctx.arc(1030, 170, 82, 0, Math.PI * 2);
    ctx.fill();

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'chronos-2046-passport.png';
    a.click();
    soundEngine.playRestoreChord();
  };

  const download3DPhoto = () => {
    const dataUrl = onCapture3DPhoto();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'chronos-2046-museum-3d.png';
    a.click();
    soundEngine.playClick();
  };

  return (
    <M3Dialog
      open={open}
      onClose={onClose}
      title={dict.passport.title}
      closeLabel={dict.exhibit.close}
    >
      <div className="flex flex-col gap-4">
        <p className="m3-body-medium opacity-85 m-0">{dict.passport.subtitle}</p>

        <div className="m3-field">
          <label htmlFor={nameId} className="m3-label-large">
            {dict.passport.nameLabel}
          </label>
          <input
            id={nameId}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={42}
            className="m3-input"
          />
        </div>

        <div
          className="p-5 rounded-3xl flex flex-col gap-2"
          style={{
            background: 'linear-gradient(135deg, #0d1430 0%, #223494 100%)',
            color: '#ffffff',
            border: '2px solid var(--md-sys-color-tertiary)',
          }}
        >
          <span className="m3-label-medium" style={{ color: '#ffd166' }}>
            {dict.passport.stampText}
          </span>
          <p className="m3-headline-medium m-0">{name.trim() || 'Nuitudiant 2026'}</p>
          <p className="m3-body-medium m-0" style={{ color: '#74f8e5' }}>
            {dict.passport.statsRestored}: {restoredCount}/{FUTURE_EXHIBITS.length} •{' '}
            {dict.passport.statsEphemeral}: {ephemeralCount}
          </p>
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
          <M3Button variant="tonal" icon="camera" onClick={download3DPhoto}>
            {dict.passport.photoDownload}
          </M3Button>
          <M3Button variant="filled" icon="badge" onClick={downloadPassportPng}>
            {dict.passport.downloadPng}
          </M3Button>
        </div>
      </div>
    </M3Dialog>
  );
}
