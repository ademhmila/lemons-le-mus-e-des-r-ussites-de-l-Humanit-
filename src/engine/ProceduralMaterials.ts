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

  const base = theme === 'dark' ? '#0e1427' : '#e1e7f7';
  const grid = theme === 'dark' ? '#243158' : '#c0cae4';
  const nodeGlow = theme === 'dark' ? 'rgba(88, 230, 211, 0.24)' : 'rgba(46, 67, 196, 0.2)';
  const speck = theme === 'dark' ? 'rgba(143, 168, 255, 0.11)' : 'rgba(55, 73, 184, 0.09)';

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Inner architectural bevel & subtle cross seams
  ctx.strokeStyle = grid;
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  // Micro-grid node accents
  ctx.fillStyle = nodeGlow;
  for (const gx of [0, size / 2, size]) {
    for (const gy of [0, size / 2, size]) {
      ctx.beginPath();
      ctx.arc(gx, gy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Iridescent terrazzo flecks
  ctx.fillStyle = speck;
  for (let i = 0; i < 140; i++) {
    const x = ((i * 73) % (size - 16)) + 8;
    const y = ((i * 139) % (size - 16)) + 8;
    const r = (i % 3) + 1.4;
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

  const ringColor = theme === 'dark' ? 'rgba(143, 168, 255, 0.45)' : 'rgba(46, 67, 196, 0.36)';
  const cyanColor = theme === 'dark' ? 'rgba(88, 230, 211, 0.42)' : 'rgba(0, 107, 96, 0.32)';
  const goldColor = theme === 'dark' ? 'rgba(255, 212, 112, 0.65)' : 'rgba(148, 93, 0, 0.5)';

  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 236, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = cyanColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 206, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = goldColor;
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 20th-anniversary degree ticks
  ctx.strokeStyle = cyanColor;
  ctx.lineWidth = 2;
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI * 2) / 20;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 195, cy + Math.sin(a) * 195);
    ctx.lineTo(cx + Math.cos(a) * 212, cy + Math.sin(a) * 212);
    ctx.stroke();
  }

  // 4 cardinal compass pointers
  ctx.strokeStyle = goldColor;
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 138, cy + Math.sin(a) * 138);
    ctx.lineTo(cx + Math.cos(a) * 244, cy + Math.sin(a) * 244);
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

/**
 * Giant 2:1 (1024x512) TV Dashboard texture matching PlaneGeometry(5.6, 2.8)
 * in the South Hall Quantum & Agentic AI Command Lounge.
 */
export function createGiantTVTexture(
  locale: Locale,
  theme: 'dark' | 'light',
  headline: string,
  creditsText: string,
  quantumPct: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  drawGiantTVCanvas(ctx, 1024, 512, locale, theme, headline, creditsText, quantumPct);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function updateGiantTVTexture(
  tex: THREE.CanvasTexture,
  locale: Locale,
  theme: 'dark' | 'light',
  headline: string,
  creditsText: string,
  quantumPct: number,
) {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  drawGiantTVCanvas(ctx, canvas.width, canvas.height, locale, theme, headline, creditsText, quantumPct);
  tex.needsUpdate = true;
}

function drawGiantTVCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  locale: Locale,
  theme: 'dark' | 'light',
  headline: string,
  creditsText: string,
  quantumPct: number,
) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  if (theme === 'dark') {
    grad.addColorStop(0, '#091026');
    grad.addColorStop(1, '#111b3d');
  } else {
    grad.addColorStop(0, '#eef2ff');
    grad.addColorStop(1, '#dce4fc');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#5c9eff';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  const fontStack =
    locale === 'ar'
      ? '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif'
      : '"Plus Jakarta Sans", "Segoe UI", Roboto, sans-serif';
  ctx.direction = locale === 'ar' ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const headerText =
    locale === 'ar'
      ? 'مركز القيادة الشخصي • الوكيل الذكي والكمومي 2046'
      : locale === 'en'
        ? 'PERSONAL COMMAND TV • AGENTIC AI & QUANTUM 2046'
        : 'ÉCRAN GÉANT • IA AGENTIQUE & QUANTIQUE 2046';

  ctx.fillStyle = '#53dbc9';
  ctx.font = `700 32px ${fontStack}`;
  ctx.fillText(headerText, w / 2, 72, w - 90);

  // Metric cards
  const fg = theme === 'dark' ? '#eef2ff' : '#11162b';
  const cardBg = theme === 'dark' ? 'rgba(30, 42, 84, 0.85)' : 'rgba(255, 255, 255, 0.88)';

  ctx.fillStyle = cardBg;
  ctx.beginPath();
  ctx.roundRect(54, 120, 440, 140, 22);
  ctx.roundRect(530, 120, 440, 140, 22);
  ctx.fill();

  ctx.fillStyle = '#ffd166';
  ctx.font = `700 44px ${fontStack}`;
  ctx.fillText(creditsText, 274, 178, 400);
  ctx.fillStyle = '#7c9eff';
  ctx.fillText(`${quantumPct}% • 4096 Qubits`, 750, 178, 400);

  ctx.fillStyle = fg;
  ctx.font = `500 24px ${fontStack}`;
  ctx.fillText(
    locale === 'ar' ? 'الرصيد المدار آلياً' : locale === 'en' ? 'Auto-Managed Capital' : 'Capital géré par IA',
    274,
    230,
    400,
  );
  ctx.fillText(
    locale === 'ar' ? 'المحاكاة الكمومية للأدوية' : locale === 'en' ? 'Quantum Drug R&D' : 'Calcul Quantique R&D',
    750,
    230,
    400,
  );

  // News ticker strip
  ctx.fillStyle = theme === 'dark' ? 'rgba(12, 18, 38, 0.92)' : 'rgba(232, 237, 252, 0.96)';
  ctx.beginPath();
  ctx.roundRect(54, 290, w - 108, 92, 18);
  ctx.fill();

  ctx.fillStyle = fg;
  ctx.font = `600 27px ${fontStack}`;
  ctx.fillText(headline, w / 2, 336, w - 140);

  // Sit prompt
  const sitPrompt =
    locale === 'ar'
      ? 'اجلس على الكرسي واضغط [E] أو انقر لفتح لوحة التحكم الكاملة'
      : locale === 'en'
        ? 'Sit on the Chair & press [E] or tap to open Full Command Center'
        : 'Asseyez-vous & appuyez sur [E] ou touchez pour ouvrir le Centre IA';
  ctx.fillStyle = '#ffd166';
  ctx.font = `700 28px ${fontStack}`;
  ctx.fillText(sitPrompt, w / 2, 438, w - 100);
}

/**
 * Generates a crisp 4:1 (512x128) floating nameplate badge for remote Co-Op explorers
 * or 3D tactical beacon callouts — guaranteed zero stretching when mapped onto 4:1 planes/sprites.
 */
export function createPlayerBadgeTexture(label: string, accentColor: string): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(10, 14, 30, 0.86)';
  ctx.beginPath();
  ctx.roundRect(14, 18, w - 28, h - 36, 46);
  ctx.fill();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(54, h / 2, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f2f5ff';
  ctx.font = '700 40px "Plus Jakarta Sans", "IBM Plex Sans Arabic", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2 + 14, h / 2 + 2, w - 120);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Retro-futuristic 4:3 (512x384) CRT screen texture for the 3D Atari Arcade Cabinets
 * matching PlaneGeometry(1.12, 0.84) in the Rotunda.
 */
export function createAtariCRTTexture(
  slot: number,
  title: string,
  accentColor: string,
  isOnline: boolean,
  topScore: number,
  locale: Locale,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  drawAtariCRTCanvas(ctx, 512, 384, slot, title, accentColor, isOnline, topScore, locale);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function updateAtariCRTTexture(
  tex: THREE.CanvasTexture,
  slot: number,
  title: string,
  accentColor: string,
  isOnline: boolean,
  topScore: number,
  locale: Locale,
): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  drawAtariCRTCanvas(ctx, canvas.width, canvas.height, slot, title, accentColor, isOnline, topScore, locale);
  tex.needsUpdate = true;
}

function drawAtariCRTCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  slot: number,
  title: string,
  accentColor: string,
  isOnline: boolean,
  topScore: number,
  locale: Locale,
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#070b18');
  grad.addColorStop(1, '#101936');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // CRT Scanlines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }

  // Pixel-bevel frame
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  const fontStack =
    locale === 'ar'
      ? '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif'
      : '"Plus Jakarta Sans", "Segoe UI", Roboto, sans-serif';

  ctx.direction = locale === 'ar' ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Top status bar
  ctx.fillStyle = isOnline ? 'rgba(0, 191, 165, 0.22)' : 'rgba(249, 171, 0, 0.2)';
  ctx.beginPath();
  ctx.roundRect(44, 34, w - 88, 44, 14);
  ctx.fill();

  ctx.fillStyle = isOnline ? '#53dbc9' : '#ffd166';
  ctx.font = `700 22px ${fontStack}`;
  const statusLabel = isOnline
    ? `ATARI #${slot} • LIVE VERCEL`
    : `ATARI #${slot} • ${locale === 'ar' ? 'جاهز للربط' : locale === 'en' ? 'INSERT URL' : 'PRÊT À LIER'}`;
  ctx.fillText(statusLabel, w / 2, 56, w - 110);

  // Title
  ctx.fillStyle = '#f4f7ff';
  ctx.font = `800 38px ${fontStack}`;
  ctx.fillText(title, w / 2, 160, w - 72);

  // Decorative retro pixel bars
  ctx.fillStyle = accentColor;
  for (let i = 0; i < 5; i++) {
    const bw = 36 - i * 4;
    ctx.fillRect(w / 2 - bw * 3 + i * (bw + 10), 218, bw, 8);
  }

  // High score or Play CTA
  ctx.fillStyle = '#ffd166';
  ctx.font = `700 24px ${fontStack}`;
  const scoreLine =
    topScore > 0
      ? `HIGH SCORE: ${topScore.toLocaleString()}`
      : locale === 'ar'
        ? 'اضغط [E] أو انقر للعب'
        : locale === 'en'
          ? 'PRESS [E] OR TAP TO PLAY'
          : 'APPUYEZ [E] OU TOUCHEZ POUR JOUER';
  ctx.fillText(scoreLine, w / 2, 294, w - 70);
}
