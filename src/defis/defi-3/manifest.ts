import type { DefiPluginManifest } from '../types';

export const manifest: DefiPluginManifest = {
  slug: 'defi-3',
  slot: 3,
  status: 'placeholder',
  title: {
    fr: 'Défi #3 — Portail Ouvert',
    en: 'Challenge #3 — Open Slot',
    ar: 'التحدي #3 — بوابة مفتوحة',
  },
  subtitle: {
    fr: 'Emplacement prêt pour votre 3e défi Nuit de l’Info 2026',
    en: 'Ready-to-mount slot for your 3rd Nuit de l’Info 2026 challenge',
    ar: 'مساحة جاهزة لتركيب التحدي الثالث في ليلة المعلوماتية 2026',
  },
  sponsor: 'Slot 3 / 5',
  portalColor: '#7C9EFF',
  icon: 'cube',
  renderMode: 'embedded',
  loader: () => import('./index'),
};
