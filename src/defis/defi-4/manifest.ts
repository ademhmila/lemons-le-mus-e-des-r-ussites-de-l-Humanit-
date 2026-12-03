import type { DefiPluginManifest } from '../types';

export const manifest: DefiPluginManifest = {
  slug: 'defi-4',
  slot: 4,
  status: 'placeholder',
  title: {
    fr: 'Défi #4 — Portail Ouvert',
    en: 'Challenge #4 — Open Slot',
    ar: 'التحدي #4 — بوابة مفتوحة',
  },
  subtitle: {
    fr: 'Emplacement prêt pour votre 4e défi Nuit de l’Info 2026',
    en: 'Ready-to-mount slot for your 4th Nuit de l’Info 2026 challenge',
    ar: 'مساحة جاهزة لتركيب التحدي الرابع في ليلة المعلوماتية 2026',
  },
  sponsor: 'Slot 4 / 5',
  portalColor: '#F9AB00',
  icon: 'accessibility',
  renderMode: 'embedded',
  loader: () => import('./index'),
};
