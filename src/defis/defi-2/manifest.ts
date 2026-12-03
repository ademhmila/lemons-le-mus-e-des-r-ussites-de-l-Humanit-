import type { DefiPluginManifest } from '../types';

export const manifest: DefiPluginManifest = {
  slug: 'defi-2',
  slot: 2,
  status: 'placeholder',
  title: {
    fr: 'Défi #2 — Portail Ouvert',
    en: 'Challenge #2 — Open Slot',
    ar: 'التحدي #2 — بوابة مفتوحة',
  },
  subtitle: {
    fr: 'Emplacement prêt pour votre 2e défi Nuit de l’Info 2026',
    en: 'Ready-to-mount slot for your 2nd Nuit de l’Info 2026 challenge',
    ar: 'مساحة جاهزة لتركيب التحدي الثاني في ليلة المعلوماتية 2026',
  },
  sponsor: 'Slot 2 / 5',
  portalColor: '#FF6B9D',
  icon: 'sparkle',
  renderMode: 'embedded',
  loader: () => import('./index'),
};
