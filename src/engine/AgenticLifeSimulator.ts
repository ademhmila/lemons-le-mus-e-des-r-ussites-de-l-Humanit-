import type { LocalizedText } from '@/arcade/types';

export type SectorId = 'quantum' | 'energy' | 'biotech' | 'robotics';

export interface CompanyUnit {
  id: string;
  sector: SectorId;
  name: LocalizedText;
  outputPct: number;
  energyCost: number;
  margin: number;
  mode: 'growth' | 'green' | 'defensive';
}

export interface MarketIndex {
  id: string;
  ticker: string;
  sector: SectorId;
  price: number;
  changePct: number;
  exposurePct: number;
}

export interface ChildTracker {
  id: string;
  name: string;
  age: number;
  school: LocalizedText;
  tutorSubject: LocalizedText;
  masteryPct: number;
  status: 'in-class' | 'vr-lab' | 'safe-transit';
  budgetReserved: number;
}

export interface WorldNewsEvent {
  id: string;
  sector: SectorId;
  impactPct: number;
  headline: LocalizedText;
  handledByAgent: boolean;
}

export interface AgentDecisionLog {
  id: string;
  cycle: number;
  tone: 'positive' | 'shield' | 'family' | 'quantum';
  message: LocalizedText;
}

export interface QuantumJob {
  name: LocalizedText;
  qubits: number;
  progress: number;
  daysSaved: number;
  completedCount: number;
}

export interface LifeSimState {
  cycle: number;
  credits: number;
  monthlyNet: number;
  stressIndex: number;
  autopilot: boolean;
  companies: CompanyUnit[];
  markets: MarketIndex[];
  children: ChildTracker[];
  quantumJob: QuantumJob;
  activeNews: WorldNewsEvent;
  agentLogs: AgentDecisionLog[];
}

const NEWS_POOL: Omit<WorldNewsEvent, 'handledByAgent'>[] = [
  {
    id: 'orbital-beam-surge',
    sector: 'energy',
    impactPct: 7.4,
    headline: {
      fr: 'Solaire Orbital +7,4 % : coûts électriques industriels en forte baisse !',
      en: 'Orbital Solar +7.4%: industrial power costs drop sharply!',
      ar: 'الطاقة الشمسية المدارية +7.4%: انخفاض حاد في تكلفة كهرباء المصانع!',
    },
  },
  {
    id: 'cobalt-volatility',
    sector: 'robotics',
    impactPct: -6.8,
    headline: {
      fr: 'Tension sur les métaux terrestres (-6,8 %) : pression sur les usines robotiques.',
      en: 'Earth mineral bottleneck (-6.8%): pressure on robotics assembly plants.',
      ar: 'أزمة معادن أرضية (-6.8%): ضغط على تكلفة مصانع الروبوتات!',
    },
  },
  {
    id: 'quantum-fold-breakthrough',
    sector: 'quantum',
    impactPct: 9.2,
    headline: {
      fr: 'Percée Quantique 4096 Qubits (+9,2 %) : découverte d’un biomatériau en 48h !',
      en: '4096-Qubit Breakthrough (+9.2%): new therapeutic compound found in 48h!',
      ar: 'قفزة كمومية بـ 4096 كيوبت (+9.2%): اكتشاف مركب علاجي جديد في 48 ساعة!',
    },
  },
  {
    id: 'biotech-regulation-dip',
    sector: 'biotech',
    impactPct: -5.5,
    headline: {
      fr: 'Repli Bourse Biotech (-5,5 %) suite au nouvel audit génomique européen.',
      en: 'Biotech market dip (-5.5%) ahead of new global genomics safety audit.',
      ar: 'تراجع مؤشر البيوتكنولوجيا (-5.5%) قبل تدقيق السلامة الجينية العالمي.',
    },
  },
  {
    id: 'asteroid-cargo-arrival',
    sector: 'robotics',
    impactPct: 8.1,
    headline: {
      fr: 'Cargo lunaire arrivé (+8,1 %) : abondance de métaux pour robots humanoïdes !',
      en: 'Lunar ore cargo docked (+8.1%): abundant metals boost humanoid robotics!',
      ar: 'وصول شحنة معادن قمرية (+8.1%): انتعاش أسهم الروبوتات والمصانع!',
    },
  },
];

const QUANTUM_PROJECTS: LocalizedText[] = [
  {
    fr: 'Molécule Neuro-Régénérative ADN-46',
    en: 'Neuro-Regenerative Molecule DNA-46',
    ar: 'مركب ترميم الأعصاب الجيني DNA-46',
  },
  {
    fr: 'Catalyseur Dessalement Solaire 99 %',
    en: '99% Solar Desalination Catalyst',
    ar: 'محفّز تحلية المياه الشمسي 99%',
  },
  {
    fr: 'Batterie Supraconductrice Sans Lithium',
    en: 'Lithium-Free Superconducting Cell',
    ar: 'بطارية فائقة التوصيل بدون ليثيوم',
  },
];

export function createInitialLifeSimState(): LifeSimState {
  return {
    cycle: 1,
    credits: 248500,
    monthlyNet: 14200,
    stressIndex: 18,
    autopilot: true,
    companies: [
      {
        id: 'solar-plant',
        sector: 'energy',
        name: {
          fr: 'Usine Micro-Grids Solaires',
          en: 'Solar Micro-Grid Plant',
          ar: 'مصنع الشبكات الشمسية الذكية',
        },
        outputPct: 92,
        energyCost: 14,
        margin: 28,
        mode: 'green',
      },
      {
        id: 'bio-lab',
        sector: 'biotech',
        name: {
          fr: 'Labo Thérapie ADN Sur Mesure',
          en: 'Custom DNA Therapy Lab',
          ar: 'مختبر العلاجات الجينية ADN',
        },
        outputPct: 88,
        energyCost: 19,
        margin: 34,
        mode: 'growth',
      },
      {
        id: 'humanoid-hub',
        sector: 'robotics',
        name: {
          fr: 'Atelier Humanoïdes & Soins',
          en: 'Humanoid & Elder-Care Hub',
          ar: 'ورشة الروبوتات البشرية والرعاية',
        },
        outputPct: 84,
        energyCost: 22,
        margin: 24,
        mode: 'growth',
      },
    ],
    markets: [
      { id: 'qtm', ticker: 'QTM-46', sector: 'quantum', price: 412.5, changePct: 3.4, exposurePct: 25 },
      { id: 'sol', ticker: 'ORB-SUN', sector: 'energy', price: 189.2, changePct: 2.1, exposurePct: 30 },
      { id: 'bio', ticker: 'DNA-MED', sector: 'biotech', price: 274.8, changePct: 1.5, exposurePct: 25 },
      { id: 'rob', ticker: 'HUM-BOT', sector: 'robotics', price: 328.0, changePct: 1.8, exposurePct: 20 },
    ],
    children: [
      {
        id: 'lina',
        name: 'Lina',
        age: 14,
        school: {
          fr: 'Pôle VR Astrophysique • Tunis-2046',
          en: 'VR Astrophysics Pod • Tunis-2046',
          ar: 'قطب المحاكاة الفضائية VR • تونس 2046',
        },
        tutorSubject: {
          fr: 'Simulation Orbitale & IA',
          en: 'Orbital Physics & AI Tutor',
          ar: 'الفيزياء المدارية وأستاذ الـ IA',
        },
        masteryPct: 91,
        status: 'vr-lab',
        budgetReserved: 12000,
      },
      {
        id: 'youssef',
        name: 'Youssef',
        age: 10,
        school: {
          fr: 'Académie Robotique & Nature',
          en: 'Robotics & Ecology Academy',
          ar: 'أكاديمية الروبوتات والبيئة',
        },
        tutorSubject: {
          fr: 'Bio-Informatique Ludique',
          en: 'Interactive Bio-Computing',
          ar: 'الحوسبة الحيوية التفاعلية',
        },
        masteryPct: 84,
        status: 'in-class',
        budgetReserved: 10500,
      },
    ],
    quantumJob: {
      name: QUANTUM_PROJECTS[0],
      qubits: 4096,
      progress: 45,
      daysSaved: 184,
      completedCount: 1,
    },
    activeNews: {
      ...NEWS_POOL[0],
      handledByAgent: true,
    },
    agentLogs: [
      {
        id: 'init-log',
        cycle: 1,
        tone: 'positive',
        message: {
          fr: 'Agent actif : fonds scolaire de Lina et Youssef verrouillé (+22 500 CR) et couverture boursière équilibrée.',
          en: 'Agent active: Lina & Youssef education reserve locked (22,500 CR) and portfolio balanced.',
          ar: 'الوكيل نشط: تم تأمين ميزانية دراسة لينا ويوسف (22,500 CR) وموازنة محفظة البورصة.',
        },
      },
    ],
  };
}

export function triggerMarketShock(prev: LifeSimState): LifeSimState {
  const idx = prev.cycle % NEWS_POOL.length;
  const news = NEWS_POOL[idx];

  let capitalDelta = 0;
  const nextMarkets = prev.markets.map((m) => {
    if (m.sector !== news.sector) return m;
    const newPrice = Math.max(40, Number((m.price * (1 + news.impactPct / 100)).toFixed(1)));
    // User portfolio impact proportional to exposure
    capitalDelta += Math.round((m.exposurePct / 100) * 120000 * (news.impactPct / 100));
    return {
      ...m,
      price: newPrice,
      changePct: news.impactPct,
    };
  });

  const nextCompanies = prev.companies.map((c) => {
    if (c.sector !== news.sector) return c;
    const marginDelta = news.impactPct > 0 ? 4 : -5;
    const energyDelta = news.sector === 'energy' && news.impactPct > 0 ? -4 : news.impactPct < 0 ? 3 : 0;
    return {
      ...c,
      margin: Math.max(8, Math.min(55, c.margin + marginDelta)),
      energyCost: Math.max(6, c.energyCost + energyDelta),
    };
  });

  const stressAdd = news.impactPct < 0 ? 22 : -4;

  const log: AgentDecisionLog = {
    id: `news-${prev.cycle}-${Date.now()}`,
    cycle: prev.cycle + 1,
    tone: news.impactPct >= 0 ? 'positive' : 'shield',
    message: {
      fr: `Événement détecté (${news.impactPct > 0 ? '+' : ''}${news.impactPct}%) — impact estimé ${capitalDelta >= 0 ? '+' : ''}${capitalDelta.toLocaleString('fr-FR')} CR.`,
      en: `Global signal (${news.impactPct > 0 ? '+' : ''}${news.impactPct}%) — raw impact ${capitalDelta >= 0 ? '+' : ''}${capitalDelta.toLocaleString('en-US')} CR.`,
      ar: `تم رصد خبر عالمي (${news.impactPct > 0 ? '+' : ''}${news.impactPct}%) — الأثر المباشر ${capitalDelta >= 0 ? '+' : ''}${capitalDelta} CR.`,
    },
  };

  return {
    ...prev,
    cycle: prev.cycle + 1,
    credits: Math.max(25000, prev.credits + capitalDelta),
    stressIndex: Math.max(5, Math.min(95, prev.stressIndex + stressAdd)),
    markets: nextMarkets,
    companies: nextCompanies,
    activeNews: { ...news, handledByAgent: false },
    agentLogs: [log, ...prev.agentLogs].slice(0, 8),
  };
}

/**
 * Utility-based Autonomous Agentic AI Algorithm:
 * 1. Hedges market exposure away from negative-shock sectors into strong sectors.
 * 2. Switches factory modes ('green' / 'defensive' / 'growth') to protect margins.
 * 3. Protects children's education fund & dispatches adaptive VR tutor boost when mastery < 88%.
 * 4. Advances Quantum molecular simulation and harvests breakthrough patent credits at 100%.
 */
export function runAgenticCycle(prev: LifeSimState): LifeSimState {
  const logs: AgentDecisionLog[] = [];
  let credits = prev.credits;
  let stress = Math.max(6, prev.stressIndex - 14);
  const nextCycle = prev.cycle + 1;

  // 1. Rebalance market exposure if active news is negative and unhandled
  const hurtSector = !prev.activeNews.handledByAgent && prev.activeNews.impactPct < 0
    ? prev.activeNews.sector
    : null;

  const bestMarket = [...prev.markets].sort((a, b) => b.changePct - a.changePct)[0];

  const markets = prev.markets.map((m) => {
    if (hurtSector && m.sector === hurtSector && m.exposurePct > 10) {
      const shifted = 10;
      credits += 2400; // Hedging loss prevention bonus
      return { ...m, exposurePct: m.exposurePct - shifted };
    }
    if (hurtSector && m.id === bestMarket.id) {
      return { ...m, exposurePct: Math.min(50, m.exposurePct + 10) };
    }
    return m;
  });

  if (hurtSector) {
    logs.push({
      id: `hedge-${nextCycle}`,
      cycle: nextCycle,
      tone: 'shield',
      message: {
        fr: `Couverture auto : -10 % d’exposition sur ${hurtSector.toUpperCase()} réalloués vers ${bestMarket.ticker} (+2 400 CR préservés).`,
        en: `Auto-hedge: shifted 10% exposure out of ${hurtSector.toUpperCase()} into ${bestMarket.ticker} (+2,400 CR saved).`,
        ar: `تحوّط آلي: خفّض الوكيل 10% من المخاطرة في ${hurtSector.toUpperCase()} وحوّلها إلى ${bestMarket.ticker} (حفظ +2,400 CR).`,
      },
    });
  }

  // 2. Optimize Companies & Factories
  let monthlyNet = 0;
  const companies = prev.companies.map((c) => {
    let mode = c.mode;
    let energyCost = c.energyCost;
    let margin = c.margin;

    if (c.energyCost >= 20 && mode !== 'green') {
      mode = 'green';
      energyCost = Math.max(9, c.energyCost - 5);
      margin = Math.min(48, c.margin + 3);
      logs.push({
        id: `plant-${c.id}-${nextCycle}`,
        cycle: nextCycle,
        tone: 'positive',
        message: {
          fr: `${c.name.fr} basculée en mode Solaire Orbital (énergie -5 %, marge +3 %).`,
          en: `${c.name.en} switched to Orbital Solar mode (energy -5%, margin +3%).`,
          ar: `تحويل ${c.name.ar} إلى الطاقة الشمسية المدارية (توفير -5% طاقة وربح +3%).`,
        },
      });
    } else if (c.sector === prev.activeNews.sector && prev.activeNews.impactPct > 0) {
      mode = 'growth';
      margin = Math.min(52, c.margin + 2);
    }

    monthlyNet += Math.round((c.outputPct / 100) * margin * 210);
    return { ...c, mode, energyCost, margin };
  });

  credits += Math.round(monthlyNet * 0.35);

  // 3. Family & Adaptive VR Education Protection
  const children = prev.children.map((ch) => {
    if (ch.masteryPct < 88) {
      const boosted = Math.min(98, ch.masteryPct + 4);
      logs.push({
        id: `edu-${ch.id}-${nextCycle}`,
        cycle: nextCycle,
        tone: 'family',
        message: {
          fr: `Suivi ${ch.name} : module VR adaptatif activé (${ch.masteryPct}% → ${boosted}%).`,
          en: `${ch.name} school guard: adaptive VR tutor session deployed (${ch.masteryPct}% → ${boosted}%).`,
          ar: `متابعة ${ch.name}: تفعيل حصة تقوية VR/IA تفاعلية (${ch.masteryPct}% ← ${boosted}%).`,
        },
      });
      return { ...ch, masteryPct: boosted, status: 'vr-lab' as const };
    }
    return ch;
  });

  // 4. Advance Quantum Job
  let qProgress = prev.quantumJob.progress + 35;
  let qCompleted = prev.quantumJob.completedCount;
  let qName = prev.quantumJob.name;
  let daysSaved = prev.quantumJob.daysSaved + 42;

  if (qProgress >= 100) {
    qProgress = 15;
    qCompleted += 1;
    credits += 18000;
    qName = QUANTUM_PROJECTS[qCompleted % QUANTUM_PROJECTS.length];
    logs.push({
      id: `qtm-${nextCycle}`,
      cycle: nextCycle,
      tone: 'quantum',
      message: {
        fr: `Calcul Quantique terminé ! Brevet validé en 48h (+18 000 CR, ${daysSaved} jours de R&D économisés).`,
        en: `Quantum simulation solved! Breakthrough patented in 48h (+18,000 CR, ${daysSaved} R&D days saved).`,
        ar: `اكتملت المحاكاة الكمومية! براءة اختراع جديدة في 48 ساعة (+18,000 CR وتوفير ${daysSaved} يوماً).`,
      },
    });
  }

  if (logs.length === 0) {
    logs.push({
      id: `steady-${nextCycle}`,
      cycle: nextCycle,
      tone: 'positive',
      message: {
        fr: `Cycle autonome #${nextCycle} : usines stables (+${monthlyNet.toLocaleString('fr-FR')} CR/cycle), enfants en sécurité.`,
        en: `Autonomous cycle #${nextCycle}: plants optimized (+${monthlyNet.toLocaleString('en-US')} CR/cycle), family protected.`,
        ar: `دورة وكيل مستقلة #${nextCycle}: المصانع مستقرة (+${monthlyNet} CR) والأبناء في أمان.`,
      },
    });
  }

  return {
    ...prev,
    cycle: nextCycle,
    credits,
    monthlyNet,
    stressIndex: stress,
    companies,
    markets,
    children,
    quantumJob: {
      ...prev.quantumJob,
      name: qName,
      progress: qProgress,
      daysSaved,
      completedCount: qCompleted,
    },
    activeNews: { ...prev.activeNews, handledByAgent: true },
    agentLogs: [...logs, ...prev.agentLogs].slice(0, 8),
  };
}
