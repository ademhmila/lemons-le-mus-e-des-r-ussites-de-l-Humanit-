import type { DefiPluginManifest } from '../types';

export const manifest: DefiPluginManifest = {
  slug: 'defi-5',
  slot: 5,
  status: 'placeholder',
  title: {
    fr: 'Défi #5 — Portail Ouvert',
    en: 'Challenge #5 — Open Slot',
    ar: 'التحدي #5 — بوابة مفتوحة',
  },
  subtitle: {
    fr: 'Emplacement prêt pour votre 5e défi Nuit de l’Info 2026',
    en: 'Ready-to-mount slot for your 5th Nuit de l’Info 2026 challenge',
    ar: 'مساحة جاهزة لتركيب التحدي الخامس في ليلة المعلوماتية 2026',
  },
  sponsor: 'Slot 5 / 5',
  portalColor: '#C084FC',
  icon: 'extension',
  renderMode: 'embedded',
  loader: () => import('./index'),
};
