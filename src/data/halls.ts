import type { HallDefinition } from './types';

export const HALLS: HallDefinition[] = [
  {
    id: 'climate',
    color: '#00BFA5',
    direction: 'north',
    spawnPosition: [0, -20.6],
    spawnYaw: Math.PI,
    tourLookAt: [0, 2.0, -34],
    title: {
      fr: 'Climat, Énergie & Espace',
      en: 'Climate, Clean Energy & Space',
      ar: 'المناخ والطاقة النظيفة والفضاء',
    },
    subtitle: {
      fr: 'Solaire orbital, fusion nucléaire & économie lunaire',
      en: 'Orbital solar, nuclear fusion & lunar economy',
      ar: 'الطاقة الشمسية المدارية والاندماج واقتصاد القمر',
    },
  },
  {
    id: 'health',
    color: '#FF6B9D',
    direction: 'east',
    spawnPosition: [20.6, 0],
    spawnYaw: Math.PI / 2,
    tourLookAt: [34, 2.0, 0],
    title: {
      fr: 'Santé & Biotechs 2046',
      en: 'Health & Biotech 2046',
      ar: 'الصحة والبيوتكنولوجيا',
    },
    subtitle: {
      fr: 'Médecine ADN sur mesure & interfaces cerveau-machine',
      en: 'DNA personalized medicine & brain-computer interfaces',
      ar: 'الطب الشخصي بالـ ADN وواجهات الدماغ والحاسوب',
    },
  },
  {
    id: 'tech',
    color: '#5C9EFF',
    direction: 'south',
    spawnPosition: [0, 20.6],
    spawnYaw: 0,
    tourLookAt: [0, 2.0, 34],
    title: {
      fr: 'IA Agentique & Quantique',
      en: 'Agentic AI & Quantum',
      ar: 'الذكاء الوكيل والكمومي',
    },
    subtitle: {
      fr: 'Agents autonomes, calcul quantique & Salon TV 3D',
      en: 'Autonomous agents, quantum computing & 3D Lounge',
      ar: 'الوكلاء المستقلون والحوسبة الكمومية وصالة التلفاز 3D',
    },
  },
  {
    id: 'insolite',
    color: '#F9AB00',
    direction: 'west',
    spawnPosition: [-20.6, 0],
    spawnYaw: -Math.PI / 2,
    tourLookAt: [-34, 2.0, 0],
    title: {
      fr: 'Éducation VR, Robots & N2I',
      en: '2046 Learning, Robots & N2I',
      ar: 'التعليم والروبوتات و20 سنة N2I',
    },
    subtitle: {
      fr: 'Simulation VR/AR, humanoïdes & 20 ans de Nuit de l’Info',
      en: 'VR/AR simulation, humanoids & 20 years of Nuit de l’Info',
      ar: 'التعليم بالمحاكاة والروبوتات البشرية و20 سنة ليلة المعلوماتية',
    },
  },
];

export function getHallById(id: string) {
  return HALLS.find((h) => h.id === id);
}

/** Deterministic NW Ephemeral Bay arc placement shared by 3D plinths and 2D/UI dialogs. */
export function getEphemeralSlotPosition(slotIndex: number): [number, number, number] {
  const safeIndex = Math.max(0, Math.floor(slotIndex));
  const angleDeg = 296 + (safeIndex % 4) * 12;
  const rad = (angleDeg * Math.PI) / 180;
  const radius = Math.max(8.0, 12.6 - Math.floor(safeIndex / 4) * 2.5);
  return [
    Number((Math.sin(rad) * radius).toFixed(2)),
    0,
    Number((Math.cos(rad) * radius).toFixed(2)),
  ];
}
