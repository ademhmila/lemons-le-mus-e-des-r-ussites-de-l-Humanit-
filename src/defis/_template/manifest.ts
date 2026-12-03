import type { DefiPluginManifest } from '../types';

/**
 * BLUEPRINT TEMPLATE FOR NEW DÉFIS:
 * 1. Copy src/defis/_template/ to src/defis/your-defi-slug/
 * 2. Update slug, slot, title, subtitle, portalColor, and renderMode
 * 3. Build your React UI inside index.tsx (or set renderMode: 'iframe' + iframeSrc)
 * 4. Run `pnpm run sync:defis` (runs automatically on dev & build)
 */
export const manifest: DefiPluginManifest = {
  slug: 'template-defi',
  slot: 99,
  status: 'placeholder',
  title: {
    fr: 'Nouveau Défi',
    en: 'New Challenge',
    ar: 'تحدٍّ جديد',
  },
  subtitle: {
    fr: 'Modèle prêt à être dupliqué dans src/defis/',
    en: 'Ready-to-duplicate plugin blueprint in src/defis/',
    ar: 'نموذج جاهز للنسخ داخل src/defis/',
  },
  sponsor: 'Nuit de l’Info 2026',
  portalColor: '#7C9EFF',
  icon: 'extension',
  renderMode: 'embedded',
  loader: () => import('./index'),
};
