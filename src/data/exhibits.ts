import type { ExhibitItem } from './types';

export const EXHIBITS: ExhibitItem[] = [
  // ================= NORTH HALL: CLIMAT & ENERGIE (z: -14..-25, x: ±2.6 / 0) =================
  {
    id: 'solar-leap-2010',
    year: 2010,
    era: 'archive',
    hallId: 'climate',
    sculptureType: 'turbine',
    position: [-2.5, 0, -15.8],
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
      fr: 'Entre 2006 et 2022, le coût du photovoltaïque a chuté de près de 90 %. Grâce aux collectifs d’ingénieurs et aux standards ouverts, des villages isolés ont accédé à une énergie propre et autonome.',
      en: 'Between 2006 and 2022, solar photovoltaic costs dropped by nearly 90%, bringing clean autonomous power to remote communities worldwide.',
      ar: 'بين 2006 و2022 انخفضت تكلفة الطاقة الشمسية بنحو 90%، مما أتاح كهرباء نظيفة ومستقلة لمجتمعات معزولة حول العالم.',
    },
    impact: {
      fr: 'Énergie décentralisée pour des millions de foyers et d’écoles.',
      en: 'Decentralized clean power for millions of homes and schools.',
      ar: 'طاقة لا مركزية نظيفة لملايين المنازل والمدارس.',
    },
  },
  {
    id: 'plastic-enzymes-2018',
    year: 2018,
    era: 'archive',
    hallId: 'climate',
    sculptureType: 'enzyme',
    position: [2.5, 0, -20.5],
    accentColor: '#26D7AE',
    title: {
      fr: 'Enzymes Mangeuses de Plastique',
      en: 'Plastic-Eating Enzymes',
      ar: 'إنزيمات تفكيك البلاستيك',
    },
    tagline: {
      fr: 'Une découverte fortuite transformée en recyclage biologique circulaire',
      en: 'A lucky bacterial discovery turned into circular bio-recycling',
      ar: 'اكتشاف بيولوجي تحول إلى إعادة تدوير حيوية نظيفة',
    },
    story: {
      fr: 'Inspirés par une bactérie découverte dans une décharge japonaise et perfectionnée par des équipes européennes, ces biocatalyseurs décomposent le PET en quelques heures pour recréer du plastique vierge à l’infini.',
      en: 'Inspired by a bacterium found at a recycling site and engineered by researchers, PETase enzymes break down plastic bottles into pure reusable monomers in hours.',
      ar: 'مستوحاة من بكتيريا طبيعية وطُوّرت في مختبرات البحث، تقوم هذه الإنزيمات بتفكيك البلاستيك إلى مكوناته الأصلية خلال ساعات.',
    },
    impact: {
      fr: 'Recyclage infini sans perte de qualité ni extraction fossile.',
      en: 'Infinite circular recycling without fossil extraction.',
      ar: 'إعادة تدوير مستدامة دون استنزاف الوقود الأحفوري.',
    },
  },
  {
    id: 'compact-fusion-2039',
    year: 2039,
    era: 'future',
    hallId: 'climate',
    sculptureType: 'fusion',
    position: [0, 0, -24.8],
    accentColor: '#00E5C4',
    title: {
      fr: 'Micro-Réacteurs à Fusion Citoyens',
      en: 'Compact Clean Fusion Grids',
      ar: 'شبكات الاندماج النظيف المدمجة',
    },
    tagline: {
      fr: 'Souvenir de 2039 : des aimants supraconducteurs à haute température',
      en: '2039 memory: high-temperature superconducting magnets',
      ar: 'ذكرى 2039: مغناطيسات فائقة التوصيل لطاقة لا تنضب',
    },
    story: {
      fr: 'En 2039, la maîtrise de la fusion magnétique compacte et des réseaux intelligents open-source permet d’alimenter dessalement et hôpitaux sans émissions carbonées ni déchets longs.',
      en: 'In 2039, compact magnetic fusion paired with open smart-grids powers desalination and hospitals with zero carbon emissions.',
      ar: 'في 2039 مكّن الاندماج المغناطيسي المدمج مع شبكات ذكية مفتوحة من تشغيل المستشفيات وتحلية المياه بصفر انبعاثات.',
    },
    impact: {
      fr: 'Abondance énergétique propre et sortie définitive des énergies fossiles.',
      en: 'Clean energy abundance and full fossil-fuel phase-out.',
      ar: 'وفرة طاقية نظيفة وإنهاء الاعتماد على الوقود الأحفوري.',
    },
    restoration: {
      question: {
        fr: 'Quel composant clé aperçu en 2046 a rendu la fusion compacte possible ?',
        en: 'Which key breakthrough glimpsed in 2046 enabled compact fusion?',
        ar: 'ما العنصر الأساسي الذي أتاح الاندماج المدمج في رؤية 2046؟',
      },
      choices: [
        { fr: 'Aimants supraconducteurs haute température', en: 'High-temperature superconducting magnets', ar: 'مغناطيسات فائقة التوصيل' },
        { fr: 'Turbines à charbon pressurisées', en: 'Pressurized coal turbines', ar: 'توربينات الفحم المضغوط' },
        { fr: 'Batteries au plomb géantes', en: 'Giant lead-acid batteries', ar: 'بطاريات الرصاص العملاقة' },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Exact ! Les aimants supraconducteurs divisent par 10 la taille des tokamaks.',
        en: 'Spot on! Superconducting magnets shrink tokamak reactors by 10x.',
        ar: 'صحيح! المغناطيسات فائقة التوصيل قلّصت حجم المفاعلات عشر مرات.',
      },
    },
  },

  // ================= EAST HALL: SANTE & VIVANT (x: 14..25, z: ±2.5 / 0) =================
  {
    id: 'crispr-2012',
    year: 2012,
    era: 'archive',
    hallId: 'health',
    sculptureType: 'dna',
    position: [15.8, 0, -2.5],
    accentColor: '#FF6B9D',
    title: {
      fr: 'CRISPR-Cas9 : Les Ciseaux du Vivant',
      en: 'CRISPR-Cas9 Gene Editing',
      ar: 'كريسبر: مقص الجينات الدقيق',
    },
    tagline: {
      fr: 'Réécrire avec précision le code génétique pour vaincre les maladies héréditaires',
      en: 'Precision DNA editing to cure inherited genetic disorders',
      ar: 'تعديل دقيق للحمض النووي لعلاج الأمراض الوراثية',
    },
    story: {
      fr: 'Issue de l’étude du système immunitaire bactérien, la découverte d’Emmanuelle Charpentier et Jennifer Doudna en 2012 a ouvert l’ère des thérapies curatives contre la drépanocytose.',
      en: 'Born from studying bacterial immunity in 2012, Charpentier and Doudna’s breakthrough unlocked curative therapies for sickle-cell disease and more.',
      ar: 'من دراسة مناعة البكتيريا عام 2012، فتح هذا الاكتشاف الباب أمام علاجات شافية لأمراض الدم الوراثية.',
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
    position: [20.5, 0, 2.5],
    accentColor: '#FF85B3',
    title: {
      fr: 'La Révolution de l’ARN Messager',
      en: 'The mRNA Therapeutic Leap',
      ar: 'ثورة الحمض النووي الريبوزي المرسال',
    },
    tagline: {
      fr: 'Des décennies de persévérance silencieuse récompensées en temps record',
      en: 'Decades of quiet persistence validated in record time',
      ar: 'عقود من المثابرة العلمية تحولت إلى حماية عالمية سريعة',
    },
    story: {
      fr: 'Grâce aux travaux de Katalin Karikó et Drew Weissman, le corps apprend à fabriquer ses propres défenses sans injecter d’agent pathogène, ouvrant la voie aux vaccins personnalisés contre le cancer.',
      en: 'Built on Katalin Karikó and Drew Weissman’s work, mRNA teaches cells to build targeted immunity, paving the way for personalized cancer therapies.',
      ar: 'بفضل أبحاث كاريكو ووايزمان، تعلّمت الخلايا بناء مناعتها بدقة، مما يمهّد للقاحات مخصّصة ضد السرطان.',
    },
    impact: {
      fr: 'Plateforme médicale rapide, modulable et salvatrice.',
      en: 'Rapid, programmable, life-saving medical platform.',
      ar: 'منصة طبية مرنة وسريعة لإنقاذ الأرواح.',
    },
  },
  {
    id: 'neuro-repair-2041',
    year: 2041,
    era: 'future',
    hallId: 'health',
    sculptureType: 'neural',
    position: [24.8, 0, 0],
    accentColor: '#FF9EC3',
    title: {
      fr: 'Ponts Neuro-Numériques Non Invasifs',
      en: 'Non-Invasive Neural Bridges',
      ar: 'الجسور العصبية الرقمية غير الجراحية',
    },
    tagline: {
      fr: 'Souvenir de 2041 : redonner mobilité et parole par ultrasons ciblés',
      en: '2041 memory: restoring mobility & speech via focused ultrasound',
      ar: 'ذكرى 2041: استعادة الحركة والنطق بدون جراحة',
    },
    story: {
      fr: 'En 2041, des bandeaux bio-compatibles décodent l’intention motrice avec une latence imperceptible et stimulent la régénération nerveuse, sans aucune chirurgie lourde.',
      en: 'By 2041, biocompatible wearables decode motor intent and guide nerve regeneration without invasive brain surgery.',
      ar: 'في 2041 تقرأ أطواق حيوية آمنة الإشارات العصبية وتحفز تجدد الأعصاب دون الحاجة لتدخل جراحي.',
    },
    impact: {
      fr: 'Autonomie retrouvée pour les personnes touchées par des lésions médullaires.',
      en: 'Restored autonomy for spinal cord injury survivors.',
      ar: 'استعادة الاستقلالية للمصابين بإصابات الحبل الشوكي.',
    },
    restoration: {
      question: {
        fr: 'Comment les ponts neuronaux de 2041 préservent-ils le confort des patients ?',
        en: 'How do 2041 neural bridges protect patient comfort?',
        ar: 'كيف تحافظ الجسور العصبية في 2041 على راحة وأمان المريض؟',
      },
      choices: [
        { fr: 'Approche non invasive sans chirurgie lourde', en: 'Non-invasive approach without heavy surgery', ar: 'تقنية غير جراحية بالكامل' },
        { fr: 'Câbles rigides externes obligatoires', en: 'Mandatory rigid external cables', ar: 'كابلات صلبة خارجية إلزامية' },
        { fr: 'Isolement total sans rééducation', en: 'Complete isolation without therapy', ar: 'عزل تام بدون إعادة تأهيل' },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Souvenir restauré ! La médecine du futur mise sur le non-invasif et la douceur.',
        en: 'Memory restored! Future medicine prioritizes gentle non-invasive care.',
        ar: 'تمت استعادة الذكرى! طب المستقبل يركّز على الرعاية اللطيفة وغير الجراحية.',
      },
    },
  },

  // ================= SOUTH HALL: TECH, IA & ESPACE (z: 14..25, x: ±2.5 / 0) =================
  {
    id: 'jwst-2022',
    year: 2022,
    era: 'archive',
    hallId: 'tech',
    sculptureType: 'telescope',
    position: [2.5, 0, 15.8],
    accentColor: '#5C9EFF',
    title: {
      fr: 'Télescope Spatial James-Webb',
      en: 'James Webb Space Telescope',
      ar: 'تلسكوب جيمس ويب الفضائي',
    },
    tagline: {
      fr: 'Dix-huit miroirs dorés dépliés à 1,5 million de kilomètres pour voir l’aube cosmique',
      en: 'Eighteen gold mirrors unfolded 1.5M km away to see cosmic dawn',
      ar: 'ثماني عشرة مرآة ذهبية ترصد فجر الكون على بُعد 1.5 مليون كم',
    },
    story: {
      fr: 'Fruit de la collaboration de milliers d’ingénieurs de plus de 14 pays, le JWST observe l’atmosphère d’exoplanètes et les premières galaxies nées après le Big Bang.',
      en: 'Built by thousands of engineers across 14+ countries, JWST analyzes exoplanet atmospheres and the earliest galaxies in the universe.',
      ar: 'ثمرة تعاون آلاف المهندسين من أكثر من 14 دولة لرصد أغلفة الكواكب الخارجية وأولى المجرات.',
    },
    impact: {
      fr: 'Données astrophysiques ouvertes aux chercheurs du monde entier.',
      en: 'Open astrophysical archives shared with scientists worldwide.',
      ar: 'بيانات فلكية مفتوحة للباحثين في كل العالم.',
    },
  },
  {
    id: 'frugal-ai-2034',
    year: 2034,
    era: 'future',
    hallId: 'tech',
    sculptureType: 'frugal-ai',
    position: [-2.5, 0, 20.5],
    accentColor: '#7FB2FF',
    title: {
      fr: 'L’IA Frugale et Souveraine',
      en: 'Frugal & Sovereign Open AI',
      ar: 'الذكاء الاصطناعي المقتصد والمفتوح',
    },
    tagline: {
      fr: 'Souvenir de 2034 : des modèles 100× plus sobres tournant en local',
      en: '2034 memory: 100× leaner models running privately on-device',
      ar: 'ذكرى 2034: نماذج أذكى بـ 100 ضعف أقل استهلاكاً للطاقة',
    },
    story: {
      fr: 'Au lieu de datacenters énergivores, l’humanité a choisi en 2034 des architectures neuromorphiques ouvertes fonctionnant sur un simple ordinateur scolaire pour traduire et enseigner.',
      en: 'Rather than energy-hungry mega-clusters, humanity pivoted in 2034 to open neuromorphic models running locally on classroom hardware.',
      ar: 'بدل مراكز البيانات المرهقة للبيئة، طوّرت البشرية عام 2034 نماذج مفتوحة تعمل محلياً على أجهزة بسيطة.',
    },
    impact: {
      fr: 'Éducation multilingue gratuite sans facture énergétique démesurée.',
      en: 'Free multilingual education without runaway energy costs.',
      ar: 'تعليم متعدد اللغات ومجاني دون استنزاف للطاقة.',
    },
    restoration: {
      question: {
        fr: 'Quelle qualité distingue l’IA de 2034 aperçue lors du voyage temporel ?',
        en: 'What defines 2034 AI seen during your time jump?',
        ar: 'ما الصفة التي تميّز الذكاء الاصطناعي لعام 2034؟',
      },
      choices: [
        { fr: 'Frugale, ouverte et exécutable en local', en: 'Frugal, open, and locally runnable', ar: 'مقتصد في الطاقة ومفتوح ويعمل محلياً' },
        { fr: 'Privée et consommant un réacteur par requête', en: 'Closed and consuming a reactor per prompt', ar: 'مغلق ويستهلك محطة طاقة لكل سؤال' },
        { fr: 'Réservée uniquement à la publicité', en: 'Restricted solely to advertising', ar: 'مقتصر على الإعلانات فقط' },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Parfait ! L’intelligence de 2046 rime avec sobriété numérique et bien commun.',
        en: 'Right! 2046 intelligence pairs digital sobriety with the common good.',
        ar: 'ممتاز! ذكاء 2046 يجمع بين الرشد الرقمي والمنفعة العامة.',
      },
    },
  },
  {
    id: 'lunar-coop-2044',
    year: 2044,
    era: 'future',
    hallId: 'tech',
    sculptureType: 'lunar-base',
    position: [0, 0, 24.8],
    accentColor: '#9AC5FF',
    title: {
      fr: 'Village Coopératif Séléné',
      en: 'Selene Cooperative Lunar Base',
      ar: 'قرية سيليني القمرية التعاونية',
    },
    tagline: {
      fr: 'Souvenir de 2044 : serres en régolithe imprimé 3D au pôle Sud lunaire',
      en: '2044 memory: 3D-printed regolith greenhouses at the lunar South Pole',
      ar: 'ذكرى 2044: دفيئات مطبوعة بتربة القمر في القطب الجنوبي',
    },
    story: {
      fr: 'Conçue comme un laboratoire de survie écologique, la station Séléné recycle 99 % de son eau et inspire directement l’agriculture aride sur Terre.',
      en: 'Designed as an ecological closed-loop lab, Selene recycles 99% of its water and directly inspires arid-land farming on Earth.',
      ar: 'صُمّمت كمختبر بيئي مغلق يعيد تدوير 99% من المياه، وألهمت تقنياتها الزراعة في المناطق القاحلة على الأرض.',
    },
    impact: {
      fr: 'Technologies spatiales transférées vers les déserts terrestres.',
      en: 'Space closed-loop tech transferred to Earth’s arid regions.',
      ar: 'نقل تقنيات الفضاء المغلقة لخدمة المناطق الصحراوية على الأرض.',
    },
    restoration: {
      question: {
        fr: 'Comment la base lunaire de 2044 aide-t-elle aussi la Terre ?',
        en: 'How does the 2044 lunar base also help life on Earth?',
        ar: 'كيف تساعد القاعدة القمرية في 2044 الحياة على كوكب الأرض أيضاً؟',
      },
      choices: [
        { fr: 'Par ses systèmes de recyclage d’eau à 99 % pour zones arides', en: 'Via 99% water-recycling systems adapted for arid regions', ar: 'بأنظمة إعادة تدوير المياه بنسبة 99% للمناطق الجافة' },
        { fr: 'En abandonnant la planète bleue', en: 'By abandoning Earth completely', ar: 'بالتخلي التام عن كوكب الأرض' },
        { fr: 'En important du plastique sur la Lune', en: 'By shipping plastic to the Moon', ar: 'بشحن البلاستيك إلى القمر' },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Exact ! L’exploration spatiale devient un miroir pour préserver la Terre.',
        en: 'Correct! Space exploration becomes a laboratory to protect Earth.',
        ar: 'صحيح! استكشاف الفضاء يصبح مختبراً لحماية الأرض.',
      },
    },
  },

  // ================= WEST HALL: INSOLITE, LEPINE & 20 ANS N2I (x: -14..-25, z: ±2.5 / 0) =================
  {
    id: 'n2i-20years-2006',
    year: 2006,
    era: 'archive',
    hallId: 'insolite',
    sculptureType: 'n2i-moon',
    position: [-15.8, 0, 2.5],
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
      fr: 'Depuis 2006, étudiants, associations et entreprises imaginent en 15 heures des solutions libres sur le climat, la santé, l’exploration extrême ou la protection des océans — dans la bonne humeur et le partage.',
      en: 'Since 2006, students, NGOs, and mentors build open-source apps in 15 hours tackling climate, health, ocean protection, and extreme exploration.',
      ar: 'منذ 2006 يبتكر الطلبة والجمعيات خلال 15 ساعة تطبيقات حرة حول المناخ والصحة والبيئة بروح التعاون والمرح.',
    },
    impact: {
      fr: 'Des milliers de vocations et de projets open-source nés avant l’aube.',
      en: 'Thousands of careers and open-source projects born before dawn.',
      ar: 'آلاف المواهب والمشاريع مفتوحة المصدر وُلدت قبل شروق الفجر.',
    },
  },
  {
    id: 'lepine-serendipity-2023',
    year: 2023,
    era: 'archive',
    hallId: 'insolite',
    sculptureType: 'bulb',
    position: [-20.5, 0, -2.5],
    accentColor: '#FFC233',
    title: {
      fr: 'Génie du Concours Lépine & Hasards Heureux',
      en: 'Concours Lépine & Happy Accidents',
      ar: 'عبقرية مسابقة ليبين والصدف السعيدة',
    },
    tagline: {
      fr: 'Des inventions insolites du quotidien nées d’un garage ou d’une erreur féconde',
      en: 'Quirky everyday breakthroughs born in workshops and happy accidents',
      ar: 'اختراعات يومية طريفة وملهمة وُلدت من ورشة بسيطة أو صدفة',
    },
    story: {
      fr: 'Des capteurs anti-gaspillage aux outils ergonomiques pour les métiers manuels, l’esprit Lépine prouve qu’une idée simple, testée avec passion, change concrètement la vie de millions de personnes.',
      en: 'From anti-waste sensors to ergonomic tools, the Concours Lépine spirit proves a humble workshop idea can transform millions of daily lives.',
      ar: 'من أجهزة منع الهدر إلى الأدوات المريحة لذوي الاحتياجات، تثبت هذه الاختراعات أن فكرة بسيطة قد تغيّر حياة الملايين.',
    },
    impact: {
      fr: 'Innovation frugale, créative et profondément humaine.',
      en: 'Frugal, inventive, and deeply human-centered engineering.',
      ar: 'ابتكار عملي وإبداعي في خدمة الإنسان مباشرة.',
    },
  },
  {
    id: 'universal-sign-2036',
    year: 2036,
    era: 'future',
    hallId: 'insolite',
    sculptureType: 'sign-wave',
    position: [-24.8, 0, 0],
    accentColor: '#FFD56B',
    title: {
      fr: 'Traducteur Universel Signes ↔ Voix',
      en: 'Real-Time Sign ↔ Speech Bridge',
      ar: 'جسر الترجمة الفورية للغة الإشارة',
    },
    tagline: {
      fr: 'Souvenir de 2036 : un musée et des villes où chaque langue est comprise',
      en: '2036 memory: museums and cities where every language is understood',
      ar: 'ذكرى 2036: متاحف ومدن تفهم كل اللغات والإشارات فوراً',
    },
    story: {
      fr: 'Né d’un projet étudiant lors d’une nuit de hackathon, ce système léger traduit en temps réel langues des signes, arabe, français et anglais avec une précision respectueuse de chaque culture.',
      en: 'Born from a student hackathon prototype, this lightweight bridge translates sign languages and spoken tongues seamlessly in real time.',
      ar: 'انطلق كمشروع طلابي في هاكاثون ليلي، ليترجم لغة الإشارة واللغات المنطوقة فوريّاً بدقة واحترام ثقافي.',
    },
    impact: {
      fr: 'Accessibilité universelle sans barrière linguistique ni sensorielle.',
      en: 'Universal accessibility with zero linguistic or sensory barriers.',
      ar: 'وصول شامل بدون أي حواجز لغوية أو حسية.',
    },
    restoration: {
      question: {
        fr: 'Quelle est l’origine de ce traducteur universel aperçu en 2036 ?',
        en: 'Where did the 2036 universal sign-speech bridge originate?',
        ar: 'كيف بدأت فكرة جسر الترجمة الفورية لعام 2036؟',
      },
      choices: [
        { fr: 'D’un prototype étudiant créé lors d’un hackathon', en: 'From a student prototype built at a hackathon', ar: 'من نموذج طلابي صُمّم في هاكاثون' },
        { fr: 'D’un brevet secret militaire', en: 'From a secret military patent', ar: 'من براءة اختراع عسكرية سرية' },
        { fr: 'D’une erreur d’imprimante 3D', en: 'From a 3D printer jam', ar: 'من عطل في طابعة ثلاثية الأبعاد' },
      ],
      correctIndex: 0,
      restoredInsight: {
        fr: 'Oui ! Les Nuitudiants d’aujourd’hui bâtissent l’accessibilité de 2046.',
        en: 'Yes! Today’s student hackers are building 2046’s accessibility.',
        ar: 'نعم! طلبة اليوم هم من يصنعون إتاحة عام 2046.',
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
  position: [-7.0, 0, 7.0],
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
