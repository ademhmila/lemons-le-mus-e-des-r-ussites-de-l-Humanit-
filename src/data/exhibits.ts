import type { ExhibitItem } from './types';

export const EXHIBITS: ExhibitItem[] = [
  // ================= NORTH HALL: CLIMAT, ENERGIE & ESPACE (z: -23.5..-41.5) =================
  {
    id: 'solar-leap-2010',
    year: 2010,
    era: 'archive',
    hallId: 'climate',
    sculptureType: 'turbine',
    position: [-3.8, 0, -23.5],
    accentColor: '#00BFA5',
    title: {
      fr: 'L’Effondrement du Coût Solaire',
      en: 'The Solar Cost Breakthrough',
      ar: 'ثورة انخفاض تكلفة الطاقة الشمسية',
    },
    tagline: {
      fr: 'Comment l’énergie du soleil est devenue la moins chère de l’histoire',
      en: 'How sunlight became the cheapest electricity in history',
      ar: 'كيف أصبحت طاقة الشمس أرخص كهرباء في التاريخ',
    },
    story: {
      fr: 'Entre 2006 et 2022, le coût du photovoltaïque a chuté de près de 90 %, apportant une électricité propre aux régions les plus isolées.',
      en: 'Between 2006 and 2022, solar photovoltaic costs plunged by ~90%, bringing clean power to remote communities worldwide.',
      ar: 'بين 2006 و2022 انخفضت تكلفة الطاقة الشمسية بنحو 90% لتصل الكهرباء النظيفة إلى المناطق المعزولة.',
    },
    impact: {
      fr: 'Énergie décentralisée pour des millions d’écoles et de foyers.',
      en: 'Decentralized clean power for millions of schools and homes.',
      ar: 'طاقة لا مركزية نظيفة لملايين المدارس والمنازل.',
    },
  },
  {
    id: 'plastic-enzymes-2018',
    year: 2018,
    era: 'archive',
    hallId: 'climate',
    sculptureType: 'enzyme',
    position: [3.8, 0, -29.5],
    accentColor: '#26D7AE',
    title: {
      fr: 'Enzymes Mangeuses de Plastique',
      en: 'Plastic-Eating Enzymes',
      ar: 'إنزيمات تفكيك البلاستيك',
    },
    tagline: {
      fr: 'Un hasard bactérien transformé en recyclage circulaire infini',
      en: 'A lucky bacterial discovery turned into circular bio-recycling',
      ar: 'اكتشاف بيولوجي تحول إلى إعادة تدوير حيوية نظيفة',
    },
    story: {
      fr: 'Perfectionnées par des chercheurs à partir d’une bactérie naturelle, les enzymes PETase décomposent le plastique en monomères purs en quelques heures.',
      en: 'Engineered from a natural bacterium, PETase enzymes break down plastic bottles into pure reusable monomers in hours.',
      ar: 'انطلاقاً من بكتيريا طبيعية، تفكك هذه الإنزيمات البلاستيك إلى مكوناته الأصلية خلال ساعات.',
    },
    impact: {
      fr: 'Recyclage biologique sans perte de qualité ni extraction fossile.',
      en: 'Circular biological recycling without fossil extraction.',
      ar: 'إعادة تدوير حيوية مستدامة دون استنزاف النفط.',
    },
  },
  {
    id: 'orbital-solar-fusion-2039',
    year: 2039,
    era: 'future',
    hallId: 'climate',
    sculptureType: 'orbital-solar',
    modelUrl: '/models/solar-sail.glb',
    modelCredit: {
      title: 'Solar Sail Concept (3D Model)',
      author: 'NASA 3D Resources',
      source: 'nasa/NASA-3D-Resources (GitHub)',
      sourceUrl: 'https://github.com/nasa/NASA-3D-Resources',
      license: 'Public Domain (NASA)',
    },
    position: [-3.8, 0, -35.5],
    accentColor: '#00E5C4',
    title: {
      fr: 'Solaire Orbital & Fusion Nucléaire',
      en: 'Space Solar Power & Nuclear Fusion',
      ar: 'الطاقة الشمسية المدارية والاندماج النووي',
    },
    tagline: {
      fr: 'Des centrales en orbite 24h/24 et des tokamaks propres à bas coût',
      en: '24/7 orbital solar stations paired with affordable clean fusion',
      ar: 'محطات شمسية مدارية تبث للأرض وطاقة اندماج رخيصة ونظيفة',
    },
    story: {
      fr: 'En 2039, des centrales solaires orbitales captent la lumière sans nuages ni nuit et la transmettent vers la Terre, tandis que la fusion nucléaire alimente usines et dessalement à coût quasi nul.',
      en: 'By 2039, orbital solar arrays harvest uninterrupted sunlight and beam clean power to Earth alongside compact nuclear fusion plants.',
      ar: 'في 2039 تلتقط المحطات المدارية ضوء الشمس بلا انقطاع وتبثه للأرض مع مفاعلات الاندماج النووي لتوفير طاقة نظيفة ورخيصة جداً.',
    },
    impact: {
      fr: 'Énergie propre illimitée jour et nuit sur toute la planète.',
      en: 'Abundant 24/7 clean energy worldwide.',
      ar: 'وفرة طاقية نظيفة ورخيصة ليلاً ونهاراً لكامل الكوكب.',
    },
    restoration: {
      question: {
        fr: 'Quel double moteur fournit une énergie propre et très peu coûteuse en 2039 ?',
        en: 'Which dual energy breakthrough powers 2039 cleanly at ultra-low cost?',
        ar: 'ما الثنائي الطاقي الذي يوفر كهرباء نظيفة ورخيصة في 2039؟',
      },
      choices: [
        {
          fr: 'Centrales solaires orbitales et fusion nucléaire',
          en: 'Orbital solar power stations and nuclear fusion',
          ar: 'الطاقة الشمسية من الفضاء والاندماج النووي',
        },
        {
          fr: 'Générateurs diesel en mer profonde',
          en: 'Deep-sea diesel generators',
          ar: 'مولدات الديزل في أعماق البحار',
        },
        {
          fr: 'Chaudières à charbon pressurisées',
          en: 'Pressurized coal boilers',
          ar: 'أفران الفحم المضغوط',
        },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Exact ! Le solaire spatial 24h/24 et la fusion libèrent la Terre des énergies fossiles.',
        en: 'Spot on! 24/7 space solar and fusion free Earth from fossil fuels.',
        ar: 'صحيح! الطاقة الشمسية الفضائية والاندماج النووي يضمنان طاقة نظيفة بلا انقطاع.',
      },
    },
  },
  {
    id: 'lunar-asteroid-economy-2045',
    year: 2045,
    era: 'future',
    hallId: 'climate',
    sculptureType: 'lunar-base',
    modelUrl: '/models/apollo-lunar.glb',
    modelCredit: {
      title: 'Apollo Lunar Module (3D Model)',
      author: 'NASA 3D Resources',
      source: 'nasa/NASA-3D-Resources (GitHub)',
      sourceUrl: 'https://github.com/nasa/NASA-3D-Resources',
      license: 'Public Domain (NASA)',
    },
    position: [3.8, 0, -41.5],
    accentColor: '#4FD8C6',
    title: {
      fr: 'Économie Spatiale, Lune & Astéroïdes',
      en: 'Lunar Bases & Asteroid Mining Economy',
      ar: 'اقتصاد الفضاء والقواعد القمرية والكويكبات',
    },
    tagline: {
      fr: 'Bases scientifiques permanentes sur la Lune et métaux rares extraits en orbite',
      en: 'Permanent lunar research hubs and asteroid rare-metal harvesting',
      ar: 'قواعد علمية دائمة على القمر واستخراج المعادن من الكويكبات',
    },
    story: {
      fr: 'En 2045, des bases industrielles et scientifiques lunaires produisent eau et carburants sur place, tandis que des sondes autonomes extraient platine et cobalt d’astéroïdes pour préserver la biosphère terrestre.',
      en: 'By 2045, permanent lunar bases produce water and propellant while autonomous harvesters mine asteroid metals without scarring Earth.',
      ar: 'في 2045 تعمل قواعد علمية وصناعية دائمة على القمر وتستخرج المعادن النادرة من الكويكبات لحماية بيئة الأرض من التعدين.',
    },
    impact: {
      fr: 'Fin des mines destructrices sur Terre et nouvel élan scientifique.',
      en: 'Protects Earth’s ecosystems while unlocking deep-space science.',
      ar: 'حماية الطبيعة على الأرض من التعدين وفتح اقتصاد فضائي مستدام.',
    },
    restoration: {
      question: {
        fr: 'Pourquoi extrait-on des métaux sur les astéroïdes en 2045 ?',
        en: 'Why does 2045 humanity harvest minerals from asteroids?',
        ar: 'ما الفائدة البيئية لاستخراج المعادن من الكويكبات في 2045؟',
      },
      choices: [
        {
          fr: 'Alimenter l’industrie sans détruire les écosystèmes terrestres',
          en: 'Supply clean tech without scarring Earth’s ecosystems',
          ar: 'توفير المعادن للصناعة دون تدمير الطبيعة على الأرض',
        },
        {
          fr: 'Remplacer toute l’agriculture terrestre par du gravier',
          en: 'Replace Earth farms with asteroid gravel',
          ar: 'تعويض الزراعة الأرضية بالحصى الفضائي',
        },
        {
          fr: 'Bloquer la lumière du soleil',
          en: 'Block out sunlight permanently',
          ar: 'حجب ضوء الشمس نهائياً',
        },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Souvenir restauré ! L’économie lunaire protège directement la planète bleue.',
        en: 'Memory restored! The lunar economy directly protects Earth.',
        ar: 'تمت استعادة الذكرى! اقتصاد الفضاء يحمي كوكب الأرض.',
      },
    },
  },

  // ================= EAST HALL: SANTE & BIOTECH 2046 (x: 23.5..41.5) =================
  {
    id: 'crispr-2012',
    year: 2012,
    era: 'archive',
    hallId: 'health',
    sculptureType: 'dna',
    position: [23.5, 0, -3.8],
    accentColor: '#FF6B9D',
    title: {
      fr: 'CRISPR-Cas9 : Les Ciseaux du Vivant',
      en: 'CRISPR-Cas9 Gene Editing',
      ar: 'كريسبر: مقص الجينات الدقيق',
    },
    tagline: {
      fr: 'Les bases moléculaires de la correction génétique de précision',
      en: 'Molecular scissors that unlocked precision genetic cures',
      ar: 'الأساس الجزيئي لتعديل الجينات وعلاج الأمراض الوراثية',
    },
    story: {
      fr: 'Découvert à partir de l’immunité bactérienne par Emmanuelle Charpentier et Jennifer Doudna, CRISPR-Cas9 a ouvert la voie aux thérapies curatives.',
      en: 'Pioneered from bacterial immunity in 2012, CRISPR-Cas9 launched targeted genetic therapies worldwide.',
      ar: 'انطلاقاً من دراسة مناعة البكتيريا عام 2012، فتح هذا الاكتشاف الباب لعلاجات جينية شافية.',
    },
    impact: {
      fr: 'Premières guérisons génétiques approuvées dès les années 2020.',
      en: 'First approved genetic cures starting in the 2020s.',
      ar: 'أول علاجات جينية معتمدة منذ عشرينيات القرن.',
    },
  },
  {
    id: 'mrna-2020',
    year: 2020,
    era: 'archive',
    hallId: 'health',
    sculptureType: 'mrna',
    position: [29.5, 0, 3.8],
    accentColor: '#FF85B3',
    title: {
      fr: 'La Révolution de l’ARN Messager',
      en: 'The mRNA Therapeutic Leap',
      ar: 'ثورة الحمض النووي الريبوزي المرسال',
    },
    tagline: {
      fr: 'Des décennies de persévérance silencieuse récompensées en temps record',
      en: 'Decades of quiet persistence validated in record time',
      ar: 'عقود من المثابرة العلمية تحولت إلى حماية طبية مرنة',
    },
    story: {
      fr: 'Les travaux de Katalin Karikó et Drew Weissman ont transformé l’ARNm en plateforme vaccinale et thérapeutique programmable.',
      en: 'Karikó and Weissman’s breakthrough turned mRNA into a programmable medical platform for vaccines and oncology.',
      ar: 'بفضل أبحاث كاريكو ووايزمان، أصبح الرنا المرسال منصة طبية قابلة للبرمجة ضد الأوبئة والأورام.',
    },
    impact: {
      fr: 'Médecine rapide, ciblée et adaptable à chaque pathologie.',
      en: 'Rapid, programmable, life-saving medicine.',
      ar: 'طب سريع الاستجابة ومخصّص لإنقاذ الأرواح.',
    },
  },
  {
    id: 'dna-personalized-2037',
    year: 2037,
    era: 'future',
    hallId: 'health',
    sculptureType: 'dna',
    position: [35.5, 0, -3.8],
    accentColor: '#FF9EC3',
    title: {
      fr: 'Médecine Personnalisée & Édition ADN',
      en: 'Personalized DNA Medicine & Prevention',
      ar: 'الطب الشخصي وتعديل الجينات',
    },
    tagline: {
      fr: 'Traitements taillés sur mesure selon l’ADN et prévention précoce des maladies héréditaires',
      en: 'Custom treatments tailored to each DNA profile before genetic illness strikes',
      ar: 'علاجات مفصّلة على قياس الـ ADN والقضاء على أمراض وراثية قبل ظهورها',
    },
    story: {
      fr: 'En 2037, chaque traitement est conçu sur mesure à partir du génome individuel : des thérapies géniques sûres corrigent les mutations héréditaires avant même l’apparition des symptômes.',
      en: 'By 2037, therapies are tailored to each patient’s exact DNA blueprint, eliminating many inherited conditions before symptoms ever appear.',
      ar: 'في 2037 تُصمّم العلاجات بدقة وفق خريطة الـ ADN الخاصة بكل شخص، مع إمكانية القضاء على أمراض وراثية عديدة قبل ظهور أعراضها.',
    },
    impact: {
      fr: 'Passage d’une médecine réactive à une prévention génétique sur mesure.',
      en: 'Shifts healthcare from late treatment to proactive genetic prevention.',
      ar: 'تحوّل الطب من العلاج المتأخر إلى الوقاية الجينية المصمّمة لكل فرد.',
    },
    restoration: {
      question: {
        fr: 'Comment la médecine de 2037 agit-elle face aux maladies héréditaires ?',
        en: 'How does 2037 personalized DNA medicine tackle inherited diseases?',
        ar: 'كيف يتعامل الطب الشخصي عام 2037 مع الأمراض الوراثية؟',
      },
      choices: [
        {
          fr: 'Traitements taillés sur l’ADN éliminant les risques avant les symptômes',
          en: 'DNA-tailored therapies preventing conditions before symptoms appear',
          ar: 'علاجات مفصّلة على الـ ADN تقضي على المرض قبل ظهوره',
        },
        {
          fr: 'Un seul médicament identique pour toute la population',
          en: 'One identical pill forced on everyone',
          ar: 'دواء واحد موحّد للجميع دون فحص',
        },
        {
          fr: 'Suppression de tout suivi médical',
          en: 'Eliminating all medical diagnostics',
          ar: 'إلغاء التحاليل الطبية تماماً',
        },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Parfait ! Le traitement sur mesure ADN protège la santé avant même la maladie.',
        en: 'Spot on! DNA-tailored care protects health before illness appears.',
        ar: 'ممتاز! الطب المفصّل على الـ ADN يحمي الإنسان قبل ظهور المرض.',
      },
    },
  },
  {
    id: 'bci-neuro-2041',
    year: 2041,
    era: 'future',
    hallId: 'health',
    sculptureType: 'bci',
    modelUrl: '/models/iridescence-suzanne.glb',
    modelCredit: {
      title: 'Iridescence Suzanne (PBR Iridescent Mesh)',
      author: 'Mathias Kanzler & Pascal Schoen (UX3D)',
      source: 'KhronosGroup/glTF-Sample-Assets (GitHub)',
      sourceUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/IridescenceSuzanne',
      license: 'CC0 1.0 Universal',
    },
    position: [41.5, 0, 3.8],
    accentColor: '#FFB3D1',
    title: {
      fr: 'Interfaces Cerveau-Ordinateur (BCI)',
      en: 'Brain-Computer Interfaces (BCI)',
      ar: 'واجهات الدماغ والحاسوب (BCI)',
    },
    tagline: {
      fr: 'Communication directe cerveau-machine pour l’autonomie motrice et l’apprentissage accéléré',
      en: 'Direct brain-machine links restoring mobility and accelerating learning',
      ar: 'تواصل مباشر بين المخ والآلة لاستعادة الحركة وتسريع التعلّم',
    },
    story: {
      fr: 'En 2041, les interfaces cerveau-ordinateur non invasives permettent aux personnes paralysées de piloter prothèses et ordinateurs par la pensée, tout en ouvrant de nouveaux protocoles d’apprentissage rapide.',
      en: 'By 2041, safe brain-computer interfaces empower people with motor disabilities to move and communicate effortlessly while accelerating skill acquisition.',
      ar: 'في 2041 تُمكّن واجهات الدماغ والحاسوب من مساعدة ذوي الإعاقات الحركية على التحكم والتواصل مباشرة، إلى جانب تسريع التعلّم ونقل المعرفة.',
    },
    impact: {
      fr: 'Autonomie retrouvée et pont cognitif inédit entre humain et machine.',
      en: 'Restored mobility and effortless cognitive accessibility.',
      ar: 'استعادة الحركة والاستقلالية وتسريع التعلّم البشري.',
    },
    restoration: {
      question: {
        fr: 'Quel double bénéfice apportent les interfaces cerveau-machine (BCI) en 2041 ?',
        en: 'What dual benefit do 2041 Brain-Computer Interfaces deliver?',
        ar: 'ما الفائدة المزدوجة لواجهات الدماغ والحاسوب (BCI) في 2041؟',
      },
      choices: [
        {
          fr: 'Aider les handicaps moteurs et accélérer l’apprentissage',
          en: 'Assist motor disabilities and accelerate learning',
          ar: 'مساعدة الإعاقات الحركية وتسريع التعلّم ونقل المعلومات',
        },
        {
          fr: 'Remplacer le sommeil par des publicités',
          en: 'Replace human sleep with ads',
          ar: 'استبدال النوم بالإعلانات',
        },
        {
          fr: 'Couper toute communication vocale',
          en: 'Disable spoken communication',
          ar: 'منع الكلام نهائياً',
        },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Souvenir restauré ! Les BCI rendent autonomie et savoir accessibles à tous.',
        en: 'Memory restored! BCIs bring autonomy and rapid learning to everyone.',
        ar: 'تمت استعادة الذكرى! واجهات الدماغ تمنح الاستقلالية والمعرفة للجميع.',
      },
    },
  },

  // ================= SOUTH HALL: IA AGENTIQUE, QUANTIQUE & SALON TV 3D (z: 23.2..46.2) =================
  {
    id: 'jwst-2022',
    year: 2022,
    era: 'archive',
    hallId: 'tech',
    sculptureType: 'telescope',
    modelUrl: '/models/jwst.glb',
    modelCredit: {
      title: 'James Webb Space Telescope (B) (3D Model)',
      author: 'NASA Goddard Space Flight Center',
      source: 'nasa/NASA-3D-Resources (GitHub)',
      sourceUrl: 'https://github.com/nasa/NASA-3D-Resources',
      license: 'Public Domain (NASA)',
    },
    position: [-3.8, 0, 23.2],
    accentColor: '#5C9EFF',
    title: {
      fr: 'Télescope Spatial James-Webb',
      en: 'James Webb Space Telescope',
      ar: 'تلسكوب جيمس ويب الفضائي',
    },
    tagline: {
      fr: 'Dix-huit miroirs dorés à 1,5 million de km pour observer l’aube cosmique',
      en: 'Eighteen gold mirrors unfolded 1.5M km away to see cosmic dawn',
      ar: 'ثماني عشرة مرآة ذهبية ترصد فجر الكون على بُعد 1.5 مليون كم',
    },
    story: {
      fr: 'Fruit de la coopération de plus de 14 pays, le JWST analyse les atmosphères d’exoplanètes et partage ses découvertes en accès ouvert.',
      en: 'Built across 14+ nations, JWST probes exoplanet atmospheres and shares cosmic discoveries openly.',
      ar: 'ثمرة تعاون أكثر من 14 دولة لرصد أغلفة الكواكب الخارجية ومشاركة البيانات فلكياً للجميع.',
    },
    impact: {
      fr: 'Archives astrophysiques ouvertes aux chercheurs du monde entier.',
      en: 'Open astrophysics data empowering global discovery.',
      ar: 'بيانات فلكية مفتوحة للباحثين في كل العالم.',
    },
  },
  {
    id: 'agentic-ai-2036',
    year: 2036,
    era: 'future',
    hallId: 'tech',
    sculptureType: 'agentic',
    position: [3.8, 0, 29.2],
    accentColor: '#7FB2FF',
    title: {
      fr: 'IA Agentique : Votre Agent Personnel Autonome',
      en: 'Agentic AI Autonomous Life Orchestrator',
      ar: 'الذكاء الاصطناعي الوكيل (Agentic AI)',
    },
    tagline: {
      fr: 'Un agent qui gère projets, négociations, finances et alertes familiales en continu',
      en: 'An autonomous personal agent managing projects, negotiations, finances & family alerts',
      ar: 'وكيل شخصي يدير مشاريعك ويفاوض مكانك وينظّم حياتك المالية والمهنية تلقائياً',
    },
    story: {
      fr: 'Au lieu de poser des questions ponctuelles à un chatbot, chaque citoyen dispose en 2036 d’un agent autonome éthique qui orchestre usines, placements boursiers, calendrier scolaire et réagit aux crises mondiales en temps réel. Asseyez-vous dans le Salon 3D au bout de cette salle pour l’essayer !',
      en: 'Instead of prompting a passive chatbot, 2036 citizens rely on an ethical autonomous agent that runs businesses, negotiates contracts, hedges market shocks, and tracks children’s schooling. Sit in the 3D Lounge Chair at the end of this hall to test it live!',
      ar: 'بدل الاكتفاء بسؤال الذكاء الاصطناعي، يمتلك كل شخص في 2036 وكيلاً مستقلاً يدير مشاريعه، يفاوض، يتابع أخبار البورصة وتأثيرها على مصانعه وأمواله، ويتابع دراسة أبنائه تلقائياً. اجلس على الكرسي في نهاية هذه القاعة لتجرّب الخوارزمية مباشرة!',
    },
    impact: {
      fr: 'Sérénité mentale et décisions financières/professionnelles optimisées 24h/24.',
      en: 'Zero mental overload with transparent 24/7 autonomous orchestration.',
      ar: 'تنظيم آلي ذكي للحياة المهنية والمالية والعائلية مع تقليل الضغط اليومي.',
    },
    restoration: {
      question: {
        fr: 'Qu’est-ce qui distingue l’IA Agentique de 2036 d’un simple assistant conversationnel ?',
        en: 'What sets 2036 Agentic AI apart from a basic Q&A chatbot?',
        ar: 'ما الذي يميّز الذكاء الاصطناعي الوكيل عن الدردشة التقليدية؟',
      },
      choices: [
        {
          fr: 'Elle agit de façon autonome pour gérer projets, négociations et finances',
          en: 'It acts autonomously to manage projects, negotiations & finances',
          ar: 'يتصرف باستقلالية لإدارة المشاريع والتفاوض وتنظيم المال تلقائياً',
        },
        {
          fr: 'Elle attend qu’on retape chaque calcul à la main',
          en: 'It requires manual spreadsheet typing for every task',
          ar: 'ينتظر إدخال كل عملية يدوياً دون أي قرار',
        },
        {
          fr: 'Elle ne fonctionne que sans données réelles',
          en: 'It ignores all real-world news and metrics',
          ar: 'يتجاهل الأخبار والمؤشرات الحقيقية تماماً',
        },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Bravo ! Rendez-vous au Salon TV 3D au fond de la salle pour piloter votre Agent IA.',
        en: 'Awesome! Walk to the 3D TV Lounge at the end of this hall to test your live AI Agent.',
        ar: 'ممتاز! توجّه إلى صالة التلفاز 3D في نهاية القاعة واجلس على الكرسي لتجربة الوكيل!',
      },
    },
  },
  {
    id: 'quantum-2046',
    year: 2046,
    era: 'future',
    hallId: 'tech',
    sculptureType: 'quantum',
    position: [-3.8, 0, 35.2],
    accentColor: '#9AC5FF',
    title: {
      fr: 'Informatique Quantique Pratique (2045–2046)',
      en: 'Practical Quantum Computing (2045–2046)',
      ar: 'الحوسبة الكمومية العملية (2045–2046)',
    },
    tagline: {
      fr: 'Concevoir de nouveaux médicaments et matériaux en quelques jours (vision Jensen Huang)',
      en: 'Designing breakthrough drugs and clean materials in days (Jensen Huang outlook)',
      ar: 'تصميم أدوية ومواد جديدة في أيام معدودة بدل سنوات (رؤية جينسن هوانغ)',
    },
    story: {
      fr: 'Comme l’avait anticipé Jensen Huang (PDG de Nvidia), les processeurs quantiques corrigés d’erreurs deviennent pleinement opérationnels à l’horizon 2045–2046 pour simuler la chimie moléculaire et résoudre des problèmes impossibles en jours au lieu de décennies.',
      en: 'Matching Nvidia CEO Jensen Huang’s 20-year outlook, fault-tolerant quantum computers become practical in 2045–2046, simulating molecular folding to design life-saving medicines in days.',
      ar: 'وفق توقعات قادة التكنولوجيا مثل جينسن هوانغ، تصبح الحواسيب الكمومية عملية تماماً في 2045–2046 لحل مسائل كيميائية معقدة وتصميم أدوية جديدة في أيام.',
    },
    impact: {
      fr: 'Découverte pharmaceutique et batteries écologiques accélérées par 1000×.',
      en: 'Accelerates drug discovery and clean-battery chemistry by 1000×.',
      ar: 'تسريع اكتشاف الأدوية والمواد النظيفة بآلاف الأضعاف.',
    },
    restoration: {
      question: {
        fr: 'Quelle application concrète de l’ordinateur quantique marque 2045–2046 ?',
        en: 'Which real-world breakthrough defines practical quantum computing in 2045–2046?',
        ar: 'ما التطبيق العملي الأبرز للحواسيب الكمومية في أفق 2045–2046؟',
      },
      choices: [
        {
          fr: 'Simuler des molécules pour concevoir de nouveaux médicaments en quelques jours',
          en: 'Simulating molecules to design new medicines in days',
          ar: 'حل مشاكل معقدة وتصميم أدوية جديدة في أيام',
        },
        {
          fr: 'Remplacer les ampoules LED par des tubes cathodiques',
          en: 'Replacing LEDs with CRT tubes',
          ar: 'استبدال المصابيح بشاشات قديمة',
        },
        {
          fr: 'Ralentir volontairement les calculs médicaux',
          en: 'Intentionally slowing down medical research',
          ar: 'إبطاء الأبحاث الطبية عمداً',
        },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Souvenir quantique restauré ! Activez aussi le Labo Quantique depuis la TV 3D.',
        en: 'Quantum memory restored! You can also run Quantum jobs from the 3D Lounge TV.',
        ar: 'تمت استعادة الذكرى الكمومية! يمكنك تشغيل محاكاة كمومية من شاشة الصالة.',
      },
    },
  },

  // ================= WEST HALL: EDUCATION VR, ROBOTIQUE & 20 ANS N2I (x: -23.5..-41.5) =================
  {
    id: 'n2i-20years-2006',
    year: 2006,
    era: 'archive',
    hallId: 'insolite',
    sculptureType: 'n2i-moon',
    position: [-23.5, 0, 3.8],
    accentColor: '#F9AB00',
    title: {
      fr: '20 Ans de Nuit de l’Info (2006–2026)',
      en: '20 Years of La Nuit de l’Info',
      ar: '20 عاماً من ليلة المعلوماتية',
    },
    tagline: {
      fr: 'Une nuit blanche créative réunissant des milliers de Nuitudiants dans 40+ villes',
      en: 'One magical all-nighter uniting thousands of students across 40+ cities',
      ar: 'ليلة إبداعية تجمع آلاف الطلبة في أكثر من 40 مدينة',
    },
    story: {
      fr: 'Depuis 2006, étudiants et collectifs conçoivent en 15 heures des projets libres pour le climat, l’exploration extrême, les océans et l’accessibilité.',
      en: 'Since 2006, students and mentors build open-source solutions in 15 hours for climate, oceans, and accessibility.',
      ar: 'منذ 2006 يبتكر الطلبة خلال 15 ساعة حلولاً مفتوحة المصدر للمناخ والبحار والإتاحة للجميع.',
    },
    impact: {
      fr: 'Des milliers de projets open-source nés avant le lever du jour.',
      en: 'Thousands of open-source prototypes born before sunrise.',
      ar: 'آلاف المشاريع مفتوحة المصدر وُلدت قبل الفجر.',
    },
  },
  {
    id: 'lepine-serendipity-2023',
    year: 2023,
    era: 'archive',
    hallId: 'insolite',
    sculptureType: 'bulb',
    position: [-29.5, 0, -3.8],
    accentColor: '#FFC233',
    title: {
      fr: 'Concours Lépine & Hasards Heureux',
      en: 'Concours Lépine & Happy Accidents',
      ar: 'مسابقة ليبين والصدف السعيدة',
    },
    tagline: {
      fr: 'Des inventions insolites du quotidien nées d’un atelier ou d’une erreur féconde',
      en: 'Quirky everyday breakthroughs born in workshops and happy accidents',
      ar: 'اختراعات يومية طريفة وملهمة وُلدت من ورشة أو صدفة سعيدة',
    },
    story: {
      fr: 'Des capteurs anti-gaspillage aux outils ergonomiques pour tous, l’esprit Lépine prouve qu’une idée simple change la vie concrète de millions de personnes.',
      en: 'From anti-waste sensors to ergonomic tools, Concours Lépine proves a humble idea can transform millions of daily lives.',
      ar: 'من حساسات منع الهدر إلى الأدوات الذكية، تثبت هذه الابتكارات أن فكرة بسيطة قد تغيّر حياة الملايين.',
    },
    impact: {
      fr: 'Ingéniosité frugale, créative et profondément humaine.',
      en: 'Frugal, inventive, deeply human-centered engineering.',
      ar: 'ابتكار عملي ومبدع في خدمة الإنسان.',
    },
  },
  {
    id: 'immersive-vr-edu-2038',
    year: 2038,
    era: 'future',
    hallId: 'insolite',
    sculptureType: 'vr-edu',
    position: [-35.5, 0, 3.8],
    accentColor: '#FFD56B',
    title: {
      fr: 'Éducation par Simulation VR/AR & Tuteurs IA',
      en: 'Immersive VR/AR Learning & Adaptive AI Tutors',
      ar: 'التعليم بالمحاكاة (VR/AR) وأساتذة الذكاء الاصطناعي',
    },
    tagline: {
      fr: 'Au-delà des manuels papier : immersion virtuelle et pédagogie adaptée en temps réel (Tracey Follows)',
      en: 'Beyond static textbooks: real-time VR/AR simulations & adaptive AI tutors (Tracey Follows)',
      ar: 'تعويض الكتب الكلاسيكية بمحاكاة افتراضية وأساتذة IA يتأقلمون مع كل تلميذ لحظياً',
    },
    story: {
      fr: 'Comme l’a prédit la futurologue Tracey Follows, les manuels figés cèdent la place en 2038 à des simulations VR/AR où l’on visite une cellule ou Mars, guidé par un tuteur IA qui s’adapte au rythme unique de chaque élève.',
      en: 'Confirming futurist Tracey Follows’ forecast, static books give way in 2038 to VR/AR simulations and AI tutors that adapt in real time to every student’s pace.',
      ar: 'كما توقعت الباحثة Tracey Follows، تتعوض الكتب الجامدة في 2038 بمحاكاة VR/AR تفاعلية وأساتذة ذكاء اصطناعي يتكيفون مع مستوى كل تلميذ في الوقت الحقيقي.',
    },
    impact: {
      fr: 'Chaque élève progresse à son rythme par l’expérience et la curiosité.',
      en: 'Every learner thrives through hands-on immersion at their own pace.',
      ar: 'تعلّم ممتع ومخصّص لكل تلميذ بالتجربة المباشرة بدل الحفظ الجامد.',
    },
    restoration: {
      question: {
        fr: 'Comment évolue l’école en 2038 selon la vision de Tracey Follows ?',
        en: 'How does 2038 education evolve according to Tracey Follows’ vision?',
        ar: 'كيف يتطوّر التعليم في 2038 حسب رؤية الباحثة Tracey Follows؟',
      },
      choices: [
        {
          fr: 'Simulations VR/AR et tuteurs IA adaptés en temps réel à chaque élève',
          en: 'VR/AR simulations and real-time adaptive AI tutors',
          ar: 'محاكاة VR/AR وأساتذة ذكاء اصطناعي يتأقلمون لحظياً مع كل تلميذ',
        },
        {
          fr: 'Interdiction de toute expérience pratique en classe',
          en: 'Banning all interactive experiments in class',
          ar: 'منع كل التجارب التفاعلية في القسم',
        },
        {
          fr: 'Retour exclusif aux tablettes d’argile',
          en: 'Returning exclusively to clay tablets',
          ar: 'العودة الحصرية للألواح الطينية',
        },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Exact ! La simulation VR/AR et l’IA bienveillante rendent la science vivante.',
        en: 'Spot on! VR/AR simulation and adaptive AI make learning come alive.',
        ar: 'صحيح! التعليم بالمحاكاة وأساتذة الـ IA يجعلون العلم تجربة حيّة.',
      },
    },
  },
  {
    id: 'humanoid-robots-2043',
    year: 2043,
    era: 'future',
    hallId: 'insolite',
    sculptureType: 'humanoid',
    modelUrl: '/models/robot-expressive.glb',
    modelCredit: {
      title: 'RobotExpressive (Animated Rigged 3D Robot)',
      author: 'Tomás Laulhé (Quaternius) & Don McCurdy',
      source: 'mrdoob/three.js examples (GitHub)',
      sourceUrl: 'https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/RobotExpressive',
      license: 'CC0 1.0 Universal',
    },
    position: [-41.5, 0, -3.8],
    accentColor: '#FFE08A',
    title: {
      fr: 'Robots Humanoïdes Physiques (2043)',
      en: 'Physical Humanoid Helpers (2043)',
      ar: 'الروبوتات الفيزيائية الشبيهة بالبشر',
    },
    tagline: {
      fr: 'Compagnons adroits dans les usines, l’agriculture durable et le soin aux aînés',
      en: 'Dexterous companions working across factories, sustainable farms & elder care',
      ar: 'روبوتات تشتغل في المصانع والفلاحة وتساعد كبار السن في المنازل',
    },
    story: {
      fr: 'En 2043, des robots humanoïdes sûrs et collaboratifs soulagent les humains des tâches pénibles en usine et en agriculture écologique, tout en veillant avec douceur sur l’autonomie des seniors à domicile.',
      en: 'By 2043, safe humanoid robots handle strenuous factory and farm work while assisting elderly people gently at home.',
      ar: 'في 2043 تتولى الروبوتات الفيزيائية الأعمال الشاقة في المصانع والفلاحة المستدامة، وتساعد كبار السن في منازلهم بأمان ورفق.',
    },
    impact: {
      fr: 'Moins de pénibilité au travail et maintien à domicile digne pour nos aînés.',
      en: 'Safer workplaces and dignified independent aging at home.',
      ar: 'تقليل المشقة المهنية ومرافقة كريمة لكبار السن في بيوتهم.',
    },
    restoration: {
      question: {
        fr: 'Où les robots humanoïdes de 2043 apportent-ils leur aide au quotidien ?',
        en: 'Where do 2043 humanoid robots assist humans in daily life?',
        ar: 'في أي مجالات تساعد الروبوتات الفيزيائية الإنسان عام 2043؟',
      },
      choices: [
        {
          fr: 'Usines, agriculture et aide à domicile pour les personnes âgées',
          en: 'Factories, farming, and caring for older adults at home',
          ar: 'في المصانع والفلاحة ومساعدة كبار السن في الديار',
        },
        {
          fr: 'Uniquement dans des musées fermés au public',
          en: 'Only locked inside closed warehouses',
          ar: 'داخل مخازن مغلقة لا يدخلها أحد',
        },
        {
          fr: 'Pour remplacer les parcs naturels par du béton',
          en: 'To pave over natural parks',
          ar: 'لتعويض الغابات بالإسمنت',
        },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Souvenir restauré ! Les humanoïdes libèrent du temps humain pour le soin et la création.',
        en: 'Memory restored! Humanoids free human time for care and creativity.',
        ar: 'تمت استعادة الذكرى! الروبوتات الفيزيائية تخفف المشقة وتدعم رعاية كبار السن.',
      },
    },
  },
];

export const FUTURE_EXHIBITS = EXHIBITS.filter((e) => e.era === 'future');

export const SEED_EPHEMERAL_EXHIBIT: ExhibitItem = {
  id: 'ephemeral-seed-2038',
  year: 2038,
  era: 'ephemeral',
  hallId: 'insolite',
  sculptureType: 'hologram',
  position: [-8.8, 0, 8.8],
  accentColor: '#C084FC',
  author: 'Équipe Nuitudiants 2026',
  title: {
    fr: 'Forêts Urbaines Bio-Luminescentes',
    en: 'Bioluminescent Urban Canopies',
    ar: 'غابات حضرية مضيئة حيوياً',
  },
  tagline: {
    fr: 'Éclairer les rues sans électricité grâce aux arbres symbiotiques',
    en: 'Zero-electricity street lighting powered by symbiotic trees',
    ar: 'إنارة الشوارع ليلاً بدون كهرباء عبر أشجار متكافلة',
  },
  story: {
    fr: 'Imaginée pour réduire la pollution lumineuse tout en rafraîchissant les villes, cette exposition éphémère montre comment les visiteurs rêvent 2046.',
    en: 'Imagined to cut light pollution while cooling summer cities, this ephemeral exhibit celebrates visitor dreams for 2046.',
    ar: 'فكرة تقلّل التلوث الضوئي وتبرّد المدن صيفاً، وتعرض كيف يتخيل زوار المتحف عام 2046.',
  },
  impact: {
    fr: 'Villes apaisées, fraîches et poétiques.',
    en: 'Calm, cooler, and poetic nocturnal cities.',
    ar: 'مدن هادئة ومنعشة وصديقة للبيئة.',
  },
};
