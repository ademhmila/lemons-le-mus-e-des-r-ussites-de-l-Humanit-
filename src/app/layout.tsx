import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Roboto, IBM_Plex_Sans_Arabic } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const roboto = Roboto({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-body',
  display: 'swap',
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CHRONOS 2046 | La Nuit de l’Info 2026',
  description:
    'Musée interactif 3D des réussites et innovations de l’Humanité (2006–2046) — 20e édition de La Nuit de l’Info.',
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#090c18' },
    { media: '(prefers-color-scheme: light)', color: '#f5f7ff' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      dir="ltr"
      data-theme="dark"
      data-contrast="standard"
      data-font-scale="1"
      className={`${plusJakarta.variable} ${roboto.variable} ${ibmPlexArabic.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body>{children}</body>
    </html>
  );
}
