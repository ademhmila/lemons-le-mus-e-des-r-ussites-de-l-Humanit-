import * as THREE from 'three';
import type { Locale } from '@/i18n/config';

/**
 * Procedural 100% open-source texture generators.
 * Signage canvases use a strict 4:1 aspect ratio (1024x256) matching PlaneGeometry(w, w/4)
 * to guarantee zero text stretching or distortion.
 */
export function createFloorTileTexture(theme: 'dark' | 'light'): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const base = theme === 'dark' ? '#12182b' : '#dfe4f2';
  const grid = theme === 'dark' ? '#1e2744' : '#c6cde3';
  const speck = theme === 'dark' ? 'rgba(143, 168, 255, 0.08)' : 'rgba(55, 73, 184, 0.07)';

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural tile seams
  ctx.strokeStyle = grid;
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  // Subtle terrazzo flecks
  ctx.fillStyle = speck;
  for (let i = 0; i < 120; i++) {
    const x = ((i * 73) % (size - 16)) + 8;
    const y = ((i * 139) % (size - 16)) + 8;
    const r = (i % 3) + 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createRotundaCompassTexture(theme: 'dark' | 'light'): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  const ringColor = theme === 'dark' ? 'rgba(143, 168, 255, 0.35)' : 'rgba(55, 73, 184, 0.32)';
  const goldColor = theme === 'dark' ? 'rgba(255, 209, 102, 0.55)' : 'rgba(138, 90, 0, 0.45)';

  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = goldColor;
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, 180, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 4 cardinal compass ticks
  ctx.strokeStyle = goldColor;
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 145, cy + Math.sin(a) * 145);
    ctx.lineTo(cx + Math.cos(a) * 240, cy + Math.sin(a) * 240);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(
  title: string,
  subtitle: string,
  accentColor: string,
  locale: Locale,
  theme: 'dark' | 'light',
): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawSignCanvas(ctx, w, h, title, subtitle, accentColor, locale, theme);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function updateSignTexture(
  tex: THREE.CanvasTexture,
  title: string,
  subtitle: string,
  accentColor: string,
  locale: Locale,
  theme: 'dark' | 'light',
) {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  drawSignCanvas(ctx, canvas.width, canvas.height, title, subtitle, accentColor, locale, theme);
  tex.needsUpdate = true;
}

function drawSignCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  title: string,
  subtitle: string,
  accentColor: string,
  locale: Locale,
  theme: 'dark' | 'light',
) {
  ctx.clearRect(0, 0, w, h);

  const bg = theme === 'dark' ? 'rgba(13, 18, 36, 0.94)' : 'rgba(244, 246, 255, 0.96)';
  const fg = theme === 'dark' ? '#eef1ff' : '#161b30';
  const subFg = theme === 'dark' ? '#b8c0e0' : '#3e4460';

  // Rounded pill card
  const r = 36;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, r);
  ctx.fill();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 8;
  ctx.stroke();

  // Accent bar
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(40, 42, w - 80, 10, 5);
  ctx.fill();

  ctx.direction = locale === 'ar' ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const fontStack =
    locale === 'ar'
      ? '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif'
      : '"Plus Jakarta Sans", "Segoe UI", Roboto, sans-serif';

  ctx.fillStyle = fg;
  ctx.font = `700 54px ${fontStack}`;
  ctx.fillText(title, w / 2, 118, w - 96);

  if (subtitle) {
    ctx.fillStyle = subFg;
    ctx.font = `500 30px ${fontStack}`;
    ctx.fillText(subtitle, w / 2, 188, w - 110);
  }
}
