import type { DefiPluginManifest } from '../types';

export const manifest: DefiPluginManifest = {
  slug: 'defi-1',
  slot: 1,
  status: 'placeholder',
  title: {
    fr: 'Défi #1 — Portail Ouvert',
    en: 'Challenge #1 — Open Slot',
    ar: 'التحدي #1 — بوابة مفتوحة',
  },
  subtitle: {
    fr: 'Emplacement prêt pour votre 1er défi Nuit de l’Info 2026',
    en: 'Ready-to-mount slot for your 1st Nuit de l’Info 2026 challenge',
    ar: 'مساحة جاهزة لتركيب التحدي الأول في ليلة المعلوماتية 2026',
  },
  sponsor: 'Slot 1 / 5',
  portalColor: '#00BFA5',
  icon: 'bolt',
  renderMode: 'embedded',
  loader: () => import('./index'),
};
