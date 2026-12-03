import type { HallDefinition } from './types';

export const HALLS: HallDefinition[] = [
  {
    id: 'climate',
    color: '#00BFA5',
    direction: 'north',
    spawnPosition: [0, -14.5],
    spawnYaw: Math.PI,
    tourLookAt: [0, 1.8, -21],
    title: {
      fr: 'Climat & Énergie',
      en: 'Climate & Energy',
      ar: 'المناخ والطاقة',
    },
    subtitle: {
      fr: 'Du solaire accessible à la fusion propre (2006–2046)',
      en: 'From accessible solar to clean fusion (2006–2046)',
      ar: 'من الطاقة الشمسية المتاحة إلى الاندماج النظيف',
    },
  },
  {
    id: 'health',
    color: '#FF6B9D',
    direction: 'east',
    spawnPosition: [14.5, 0],
    spawnYaw: Math.PI / 2,
    tourLookAt: [21, 1.8, 0],
    title: {
      fr: 'Santé & Vivant',
      en: 'Health & Life',
      ar: 'الصحة والحياة',
    },
    subtitle: {
      fr: 'Ciseaux génétiques, vaccins ARNm et neuro-réparation',
      en: 'Gene scissors, mRNA vaccines & neural restoration',
      ar: 'تعديل الجينات ولقاحات الرنا وإصلاح الأعصاب',
    },
  },
  {
    id: 'tech',
    color: '#5C9EFF',
    direction: 'south',
    spawnPosition: [0, 14.5],
    spawnYaw: 0,
    tourLookAt: [0, 1.8, 21],
    title: {
      fr: 'Tech, IA & Espace',
      en: 'Tech, AI & Space',
      ar: 'التقنية والذكاء والفضاء',
    },
    subtitle: {
      fr: 'IA frugale, télescope Webb et bases lunaires ouvertes',
      en: 'Frugal AI, Webb telescope & open lunar habitats',
      ar: 'ذكاء اصطناعي مقتصد وتلسكوب ويب وقواعد قمرية',
    },
  },
  {
    id: 'insolite',
    color: '#F9AB00',
    direction: 'west',
    spawnPosition: [-14.5, 0],
    spawnYaw: -Math.PI / 2,
    tourLookAt: [-21, 1.8, 0],
    title: {
      fr: 'Insolite, Lépine & 20 ans N2I',
      en: 'Curiosities, Lépine & 20y N2I',
      ar: 'اختراعات غريبة و20 سنة N2I',
    },
    subtitle: {
      fr: 'Hasards heureux, inventeurs passionnés et Nuitudiants',
      en: 'Happy accidents, passionate inventors & Nuitudiants',
      ar: 'صدف سعيدة ومخترعون شغوفون وطلبة الليلة',
    },
  },
];

export function getHallById(id: string) {
  return HALLS.find((h) => h.id === id);
}
