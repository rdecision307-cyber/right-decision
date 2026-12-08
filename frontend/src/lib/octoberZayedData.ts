// RD-04 Transparency Notice:
// 1) District rentPerSqmEgp & buyPerSqmEgp ranges are benchmarked from Q4 2026 commercial listings (n = 45, see docs/COMMERCIAL_RENT_SAMPLE_45.csv).
// 2) Relative scoring indices (footfallScore, accessibilityScore, competitionIndex, revenueMultiplier) are internal heuristic weights (2026-Q4) for scenario comparison, not live POS feeds.
export const BENCHMARK_METADATA = {
  source: "Right Decision Internal Spatial Benchmark Model (6th of October & Sheikh Zayed)",
  asOfDate: "2026-12-01",
  methodology: "Relative commercial zone weighting (road hierarchy, residential density, retail clustering)",
  isBenchmarkEstimate: true,
} as const;

export interface StaffRole {
  id: string;
  titleAr: string;
  titleEn: string;
  count: number;
  monthlySalaryEgp: number;
}

export interface BusinessSector {
  id: string;
  nameAr: string;
  nameEn: string;
  icon: string;
  recommendedAreaSqm: number;
  fitoutPerSqmEgp: number;
  equipmentCostEgp: number;
  licensingAndWorkingCapEgp: number;
  baseMonthlyRevenueEgp: number;
  grossMarginRatio: number; // e.g. 0.62 means 62% contribution margin after COGS
  utilitiesAndMarketingRatio: number; // % of revenue
  defaultStaff: StaffRole[];
}

export interface CommercialLocation {
  id: string;
  nameAr: string;
  nameEn: string;
  city: "october" | "zayed";
  type: "mall" | "district" | "corridor";
  tier: "A+" | "A" | "B+" | "B";
  lat: number;
  lng: number;
  rentPerSqmEgp: number;
  buyPerSqmEgp: number;
  footfallScore: number; // 1-100
  accessibilityScore: number; // 1-100
  competitionIndex: number; // 1-100 (higher = more saturated)
  revenueMultiplier: number; // impacts expected revenue based on traffic & spending power
  idealSectors: string[];
  notesAr: string;
  notesEn: string;
}

export interface CompetitorMarker {
  id: string;
  nameAr: string;
  nameEn: string;
  sectorId: string;
  locationId: string;
  lat: number;
  lng: number;
  priceTier: "$" | "$$" | "$$$";
  strengthAr: string;
  strengthEn: string;
}

export interface CommercialUnit {
  id: string;
  titleAr: string;
  titleEn: string;
  locationId: string;
  dealType: "rent" | "buy";
  areaSqm: number;
  monthlyRentEgp?: number;
  totalPriceEgp?: number;
  finishingAr: string;
  finishingEn: string;
  lat: number;
  lng: number;
}

export interface FeasibilityInput {
  sectorId: string;
  locationId: string;
  budgetEgp: number;
  areaSqm: number;
  dealType: "rent" | "buy";
  customStaff: StaffRole[];
  extraMonthlyExpensesEgp: number;
}

export interface FeasibilityResult {
  sector: BusinessSector;
  location: CommercialLocation;
  initialCapexEgp: number;
  propertyAcquisitionOrDepositEgp: number;
  totalStartupCostEgp: number;
  budgetGapEgp: number; // positive = surplus, negative = deficit
  expectedMonthlyRevenueEgp: number;
  cogsEgp: number;
  grossProfitEgp: number;
  monthlyRentEgp: number;
  totalMonthlyPayrollEgp: number;
  utilitiesAndMarketingEgp: number;
  totalMonthlyOpexEgp: number;
  netMonthlyProfitEgp: number;
  annualNetProfitEgp: number;
  breakEvenMonths: number | null;
  annualRoiPercent: number;
  locationFitScore: number;
  verdict: "GO" | "REVISE" | "HIGH_RISK";
}

export const SECTORS: BusinessSector[] = [
  {
    id: "micro_coffee_kiosk",
    nameAr: "☕ كشك قهوة ومشروبات سريعة (مشروع متناهي الصغر)",
    nameEn: "Micro Coffee & Grab-and-Go Kiosk",
    icon: "?",
    recommendedAreaSqm: 10,
    fitoutPerSqmEgp: 2200,
    equipmentCostEgp: 18000,
    licensingAndWorkingCapEgp: 10000,
    baseMonthlyRevenueEgp: 48000,
    grossMarginRatio: 0.65,
    utilitiesAndMarketingRatio: 0.08,
    defaultStaff: [
      { id: "barista_micro", titleAr: "باريستا / مشغل كشك", titleEn: "Kiosk Operator / Barista", count: 1, monthlySalaryEgp: 6500 },
    ],
  },
  {
    id: "mini_retail_shop",
    nameAr: "محل تجزئة مصغّر / ميني ماركت",
    nameEn: "Neighborhood Mini-Retail & Convenience Shop",
    icon: "??",
    recommendedAreaSqm: 18,
    fitoutPerSqmEgp: 2500,
    equipmentCostEgp: 25000,
    licensingAndWorkingCapEgp: 35000,
    baseMonthlyRevenueEgp: 85000,
    grossMarginRatio: 0.34,
    utilitiesAndMarketingRatio: 0.06,
    defaultStaff: [
      { id: "cashier_mini", titleAr: "بائع / كاشير", titleEn: "Shopkeeper / Cashier", count: 1, monthlySalaryEgp: 6000 },
    ],
  },
  {
    id: "specialty_cafe",
    nameAr: "🧋 كافيه ومحمصة قهوة مختصة",
    nameEn: "Specialty Coffee & Roastery",
    icon: "☕",
    recommendedAreaSqm: 85,
    fitoutPerSqmEgp: 14000,
    equipmentCostEgp: 650000,
    licensingAndWorkingCapEgp: 250000,
    baseMonthlyRevenueEgp: 420000,
    grossMarginRatio: 0.68,
    utilitiesAndMarketingRatio: 0.09,
    defaultStaff: [
      { id: "mgr", titleAr: "مدير فرع", titleEn: "Branch Manager", count: 1, monthlySalaryEgp: 14000 },
      { id: "barista", titleAr: "باريستا محترف", titleEn: "Head & Shift Barista", count: 3, monthlySalaryEgp: 8500 },
      { id: "service", titleAr: "ويتر وكاشير", titleEn: "Floor & Cashier", count: 2, monthlySalaryEgp: 6500 },
    ],
  },
  {
    id: "casual_restaurant",
    nameAr: "مطعم وجبات سريعة / كاجوال",
    nameEn: "Fast Casual Restaurant",
    icon: "🍔",
    recommendedAreaSqm: 120,
    fitoutPerSqmEgp: 16500,
    equipmentCostEgp: 950000,
    licensingAndWorkingCapEgp: 350000,
    baseMonthlyRevenueEgp: 680000,
    grossMarginRatio: 0.58,
    utilitiesAndMarketingRatio: 0.10,
    defaultStaff: [
      { id: "mgr", titleAr: "مدير مطعم", titleEn: "Restaurant Manager", count: 1, monthlySalaryEgp: 16000 },
      { id: "chef", titleAr: "شيف رئيسي ومساعدين", titleEn: "Kitchen Chefs", count: 4, monthlySalaryEgp: 9500 },
      { id: "crew", titleAr: "كاشير وتجهيز طلبات", titleEn: "Counter & Prep Crew", count: 3, monthlySalaryEgp: 6500 },
    ],
  },
  {
    id: "bakery_pastry",
    nameAr: "مخبز وحلواني شرقي وغربي",
    nameEn: "Artisan Bakery & Patisserie",
    icon: "🥐",
    recommendedAreaSqm: 110,
    fitoutPerSqmEgp: 15000,
    equipmentCostEgp: 880000,
    licensingAndWorkingCapEgp: 300000,
    baseMonthlyRevenueEgp: 590000,
    grossMarginRatio: 0.62,
    utilitiesAndMarketingRatio: 0.09,
    defaultStaff: [
      { id: "baker", titleAr: "شيف خباز وحلواني", titleEn: "Master Baker & Pastry Chef", count: 3, monthlySalaryEgp: 11000 },
      { id: "sales", titleAr: "مسؤول مبيعات وكاشير", titleEn: "Counter Sales & Cashier", count: 3, monthlySalaryEgp: 6500 },
    ],
  },
  {
    id: "pharmacy",
    nameAr: "صيدلية ومستحضرات تجميل",
    nameEn: "Pharmacy & Dermocosmetics",
    icon: "💊",
    recommendedAreaSqm: 75,
    fitoutPerSqmEgp: 12000,
    equipmentCostEgp: 350000,
    licensingAndWorkingCapEgp: 950000,
    baseMonthlyRevenueEgp: 750000,
    grossMarginRatio: 0.28,
    utilitiesAndMarketingRatio: 0.04,
    defaultStaff: [
      { id: "pharm", titleAr: "صيدلي مدير ومناوب", titleEn: "Licensed Pharmacists", count: 3, monthlySalaryEgp: 13500 },
      { id: "assist", titleAr: "مساعد صيدلي ودليفري", titleEn: "Pharmacy Assistant & Delivery", count: 3, monthlySalaryEgp: 6200 },
    ],
  },
  {
    id: "supermarket",
    nameAr: "سوبر ماركت وميني ماركت",
    nameEn: "Neighborhood Supermarket",
    icon: "🛒",
    recommendedAreaSqm: 160,
    fitoutPerSqmEgp: 11000,
    equipmentCostEgp: 720000,
    licensingAndWorkingCapEgp: 1100000,
    baseMonthlyRevenueEgp: 980000,
    grossMarginRatio: 0.24,
    utilitiesAndMarketingRatio: 0.05,
    defaultStaff: [
      { id: "mgr", titleAr: "مدير فرع ومخزن", titleEn: "Store & Inventory Manager", count: 1, monthlySalaryEgp: 14000 },
      { id: "cashier", titleAr: "كاشير وموظف أرفف", titleEn: "Cashiers & Stock Clerks", count: 4, monthlySalaryEgp: 6500 },
      { id: "delivery", titleAr: "طيار توصيل طلبات", titleEn: "Delivery Riders", count: 2, monthlySalaryEgp: 6000 },
    ],
  },
  {
    id: "polyclinic",
    nameAr: "عيادات طبية متخصصة / مركز أسنان",
    nameEn: "Specialized Polyclinic / Dental Center",
    icon: "🩺",
    recommendedAreaSqm: 130,
    fitoutPerSqmEgp: 16000,
    equipmentCostEgp: 1200000,
    licensingAndWorkingCapEgp: 300000,
    baseMonthlyRevenueEgp: 540000,
    grossMarginRatio: 0.76,
    utilitiesAndMarketingRatio: 0.11,
    defaultStaff: [
      { id: "nurse", titleAr: "تمريض ومساعد طبيب", titleEn: "Clinical Nurses", count: 3, monthlySalaryEgp: 8500 },
      { id: "reception", titleAr: "استقبال وحجوزات", titleEn: "Front Desk & CRM", count: 2, monthlySalaryEgp: 7000 },
    ],
  },
  {
    id: "gym_fitness",
    nameAr: "🏋️ نادي رياضي ولياقة بدنية (Gym)",
    nameEn: "Fitness Club & Boutique Gym",
    icon: "🏋️",
    recommendedAreaSqm: 280,
    fitoutPerSqmEgp: 9500,
    equipmentCostEgp: 1450000,
    licensingAndWorkingCapEgp: 250000,
    baseMonthlyRevenueEgp: 510000,
    grossMarginRatio: 0.85,
    utilitiesAndMarketingRatio: 0.12,
    defaultStaff: [
      { id: "coach", titleAr: "مدربين لياقة معتمدين", titleEn: "Certified Fitness Trainers", count: 4, monthlySalaryEgp: 9500 },
      { id: "front", titleAr: "مبيعات واستقبال ونظافة", titleEn: "Membership Sales & Support", count: 3, monthlySalaryEgp: 6800 },
    ],
  },
  {
    id: "beauty_salon",
    nameAr: "مركز تجميل وعناية بالبشرة",
    nameEn: "Beauty Salon & Aesthetic Spa",
    icon: "💇‍♀️",
    recommendedAreaSqm: 100,
    fitoutPerSqmEgp: 15500,
    equipmentCostEgp: 520000,
    licensingAndWorkingCapEgp: 200000,
    baseMonthlyRevenueEgp: 390000,
    grossMarginRatio: 0.72,
    utilitiesAndMarketingRatio: 0.11,
    defaultStaff: [
      { id: "specialist", titleAr: "أخصائيين تجميل وشعر", titleEn: "Senior Stylists & Therapists", count: 4, monthlySalaryEgp: 9000 },
      { id: "recep", titleAr: "استقبال وحجوزات", titleEn: "Receptionist", count: 1, monthlySalaryEgp: 6500 },
    ],
  },
  {
    id: "coworking",
    nameAr: "مساحة عمل مشتركة ومكاتب إدارية",
    nameEn: "Coworking Space & Serviced Offices",
    icon: "💻",
    recommendedAreaSqm: 220,
    fitoutPerSqmEgp: 11500,
    equipmentCostEgp: 480000,
    licensingAndWorkingCapEgp: 200000,
    baseMonthlyRevenueEgp: 360000,
    grossMarginRatio: 0.84,
    utilitiesAndMarketingRatio: 0.12,
    defaultStaff: [
      { id: "comm", titleAr: "مدير مجتمع وتشغيل", titleEn: "Community & Ops Manager", count: 1, monthlySalaryEgp: 13000 },
      { id: "ops", titleAr: "استقبال وضيافة", titleEn: "Front Desk & Hospitality", count: 2, monthlySalaryEgp: 6500 },
    ],
  },
  {
    id: "fashion_retail",
    nameAr: "معرض ملابس وأزياء وإكسسوارات",
    nameEn: "Fashion & Apparel Retail Store",
    icon: "👕",
    recommendedAreaSqm: 90,
    fitoutPerSqmEgp: 13000,
    equipmentCostEgp: 240000,
    licensingAndWorkingCapEgp: 650000,
    baseMonthlyRevenueEgp: 460000,
    grossMarginRatio: 0.48,
    utilitiesAndMarketingRatio: 0.10,
    defaultStaff: [
      { id: "mgr", titleAr: "مدير معرض", titleEn: "Store Manager", count: 1, monthlySalaryEgp: 12500 },
      { id: "sales", titleAr: "مسؤول مبيعات", titleEn: "Retail Sales Associates", count: 3, monthlySalaryEgp: 7000 },
    ],
  },
  {
    id: "nursery_edtech",
    nameAr: "حضانة أطفال / مركز تنمية مهارات",
    nameEn: "Early Childhood Nursery & Academy",
    icon: "🎨",
    recommendedAreaSqm: 240,
    fitoutPerSqmEgp: 10500,
    equipmentCostEgp: 420000,
    licensingAndWorkingCapEgp: 280000,
    baseMonthlyRevenueEgp: 410000,
    grossMarginRatio: 0.80,
    utilitiesAndMarketingRatio: 0.08,
    defaultStaff: [
      { id: "dir", titleAr: "مديرة تربوية", titleEn: "Academic Director", count: 1, monthlySalaryEgp: 15000 },
      { id: "teachers", titleAr: "معلمات ومشرفات", titleEn: "Early Childhood Educators", count: 5, monthlySalaryEgp: 7500 },
      { id: "nanny", titleAr: "رعاية ونظافة وأمن", titleEn: "Caregivers & Security", count: 3, monthlySalaryEgp: 5800 },
    ],
  },
  {
    id: "auto_care",
    nameAr: "مركز عناية بالسيارات وصيانة سريعة",
    nameEn: "Auto Detailing & Quick Service Center",
    icon: "🚗",
    recommendedAreaSqm: 200,
    fitoutPerSqmEgp: 8500,
    equipmentCostEgp: 680000,
    licensingAndWorkingCapEgp: 220000,
    baseMonthlyRevenueEgp: 450000,
    grossMarginRatio: 0.64,
    utilitiesAndMarketingRatio: 0.08,
    defaultStaff: [
      { id: "tech", titleAr: "فنيين صيانة وعناية", titleEn: "Auto Technicians", count: 4, monthlySalaryEgp: 9000 },
      { id: "sup", titleAr: "مشرف استقبال عملاء", titleEn: "Service Advisor", count: 1, monthlySalaryEgp: 12000 },
    ],
  },
];

// 47 Verified Locations across 6th of October & El Sheikh Zayed
export const LOCATIONS: CommercialLocation[] = [
  // ==================== 16 MAJOR MALLS & COMMERCIAL HUBS ====================
  {
    id: "mall_of_arabia",
    nameAr: "مول العرب - ميدان جهينة",
    nameEn: "Mall of Arabia - Juhayna Sq.",
    city: "october",
    type: "mall",
    tier: "A+",
    lat: 30.0074,
    lng: 30.9737,
    rentPerSqmEgp: 2200,
    buyPerSqmEgp: 145000,
    footfallScore: 98,
    accessibilityScore: 95,
    competitionIndex: 88,
    revenueMultiplier: 1.55,
    idealSectors: ["specialty_cafe", "casual_restaurant", "fashion_retail", "beauty_salon"],
    notesAr: "أعلى كثافة زوار في غرب القاهرة؛ مثالي للعلامات التجارية ذات الهامش المرتفع.",
    notesEn: "Highest footfall in West Cairo; ideal for high-margin retail & F&B brands.",
  },
  {
    id: "mall_of_egypt",
    nameAr: "مول مصر - طريق الواحات",
    nameEn: "Mall of Egypt - Wahat Rd.",
    city: "october",
    type: "mall",
    tier: "A+",
    lat: 29.9722,
    lng: 31.0163,
    rentPerSqmEgp: 2350,
    buyPerSqmEgp: 155000,
    footfallScore: 97,
    accessibilityScore: 93,
    competitionIndex: 86,
    revenueMultiplier: 1.58,
    idealSectors: ["fashion_retail", "casual_restaurant", "specialty_cafe"],
    notesAr: "وجهة تسوق وترفيه إقليمية بقوة شرائية مرتفعة جداً.",
    notesEn: "Regional shopping & entertainment destination with premium spending power.",
  },
  {
    id: "arkan_plaza",
    nameAr: "أركان بلازا - الشيخ زايد",
    nameEn: "Arkan Plaza - El Sheikh Zayed",
    city: "zayed",
    type: "mall",
    tier: "A+",
    lat: 30.0209,
    lng: 31.0031,
    rentPerSqmEgp: 2400,
    buyPerSqmEgp: 165000,
    footfallScore: 95,
    accessibilityScore: 92,
    competitionIndex: 84,
    revenueMultiplier: 1.62,
    idealSectors: ["specialty_cafe", "casual_restaurant", "polyclinic", "coworking"],
    notesAr: "المركز التجاري والإداري الأرقى في الشيخ زايد بمزيج من الشركات والمطاعم.",
    notesEn: "Premier commercial & administrative hub in Sheikh Zayed with corporate & dining traffic.",
  },
  {
    id: "americana_plaza",
    nameAr: "أمريكانا بلازا - الشيخ زايد",
    nameEn: "Americana Plaza - Sheikh Zayed",
    city: "zayed",
    type: "mall",
    tier: "A",
    lat: 30.0226,
    lng: 31.0079,
    rentPerSqmEgp: 1750,
    buyPerSqmEgp: 120000,
    footfallScore: 89,
    accessibilityScore: 91,
    competitionIndex: 80,
    revenueMultiplier: 1.38,
    idealSectors: ["casual_restaurant", "specialty_cafe", "bakery_pastry"],
    notesAr: "وجهة عائلية وترفيهية نشطة طوال الأسبوع بجوار محور 26 يوليو.",
    notesEn: "Active family dining & cinema hub right off 26th of July Corridor.",
  },
  {
    id: "capital_business_park",
    nameAr: "كابيتال بيزنس بارك - زايد",
    nameEn: "Capital Business Park - Zayed",
    city: "zayed",
    type: "mall",
    tier: "A+",
    lat: 30.0247,
    lng: 31.0124,
    rentPerSqmEgp: 1900,
    buyPerSqmEgp: 135000,
    footfallScore: 86,
    accessibilityScore: 90,
    competitionIndex: 72,
    revenueMultiplier: 1.42,
    idealSectors: ["specialty_cafe", "coworking", "polyclinic", "casual_restaurant"],
    notesAr: "تجمع ضخم لمقرات الشركات والبنوك؛ طلب صباحي ومسائي ثابت.",
    notesEn: "Major corporate & banking complex generating steady weekday breakfast/lunch demand.",
  },
  {
    id: "walk_of_cairo",
    nameAr: "ووك أوف كايرو (WOC) - سوديك ويست",
    nameEn: "Walk of Cairo - SODIC West",
    city: "zayed",
    type: "mall",
    tier: "A+",
    lat: 30.0564,
    lng: 30.9554,
    rentPerSqmEgp: 2100,
    buyPerSqmEgp: 148000,
    footfallScore: 88,
    accessibilityScore: 85,
    competitionIndex: 74,
    revenueMultiplier: 1.48,
    idealSectors: ["specialty_cafe", "casual_restaurant", "fashion_retail", "gym_fitness"],
    notesAr: "ممشى تجاري مفتوح يخدم سكان كمبوندات زايد الجديدة وبيفرلي هيلز.",
    notesEn: "Open-air lifestyle promenade serving New Zayed and Beverly Hills residents.",
  },
  {
    id: "galleria_40",
    nameAr: "جاليريا 40 - الشيخ زايد",
    nameEn: "Galleria 40 - El Sheikh Zayed",
    city: "zayed",
    type: "mall",
    tier: "A",
    lat: 30.0218,
    lng: 30.9985,
    rentPerSqmEgp: 1850,
    buyPerSqmEgp: 130000,
    footfallScore: 85,
    accessibilityScore: 89,
    competitionIndex: 75,
    revenueMultiplier: 1.36,
    idealSectors: ["specialty_cafe", "coworking", "beauty_salon", "polyclinic"],
    notesAr: "بيئة تجمع بين المكاتب الإدارية والعيادات والمطاعم الراقية.",
    notesEn: "Balanced mix of corporate offices, clinics, and upscale dining.",
  },
  {
    id: "park_street",
    nameAr: "بارك ستريت - الشيخ زايد",
    nameEn: "Park Street - El Sheikh Zayed",
    city: "zayed",
    type: "mall",
    tier: "A+",
    lat: 30.0195,
    lng: 31.0012,
    rentPerSqmEgp: 2150,
    buyPerSqmEgp: 150000,
    footfallScore: 90,
    accessibilityScore: 90,
    competitionIndex: 78,
    revenueMultiplier: 1.46,
    idealSectors: ["polyclinic", "specialty_cafe", "casual_restaurant", "beauty_salon"],
    notesAr: "موقع استراتيجي في قلب زايد يتميز بسهولة الوصول ومواقف السيارات.",
    notesEn: "Prime central Zayed hub with strong parking and medical/F&B synergy.",
  },
  {
    id: "dandy_mall",
    nameAr: "داندي ميجا مول - طريق الإسكندرية",
    nameEn: "Dandy Mega Mall - Alex Desert Rd.",
    city: "zayed",
    type: "mall",
    tier: "A",
    lat: 30.0628,
    lng: 31.0265,
    rentPerSqmEgp: 1650,
    buyPerSqmEgp: 112000,
    footfallScore: 87,
    accessibilityScore: 94,
    competitionIndex: 70,
    revenueMultiplier: 1.32,
    idealSectors: ["fashion_retail", "casual_restaurant", "specialty_cafe", "supermarket"],
    notesAr: "بوابة الدخول من طريق مصر إسكندرية الصحراوي والقرية الذكية.",
    notesEn: "Gateway hub connecting Cairo-Alex Desert Road and Smart Village commuters.",
  },
  {
    id: "hyper_one_hub",
    nameAr: "منطقة هايبر وان - المدخل الرئيسي",
    nameEn: "Hyper One Commercial Zone",
    city: "zayed",
    type: "mall",
    tier: "A",
    lat: 30.0259,
    lng: 31.0185,
    rentPerSqmEgp: 1700,
    buyPerSqmEgp: 118000,
    footfallScore: 93,
    accessibilityScore: 96,
    competitionIndex: 82,
    revenueMultiplier: 1.37,
    idealSectors: ["pharmacy", "bakery_pastry", "specialty_cafe", "auto_care"],
    notesAr: "نقطة ارتكاز يومية للمتسوقين من أكتوبر وزايد على محور 26 يوليو.",
    notesEn: "Daily high-frequency shopping anchor for both October and Zayed residents.",
  },
  {
    id: "diamond_mall",
    nameAr: "دايموند مول - المحور المركزي",
    nameEn: "Diamond Mall - Central Axis",
    city: "october",
    type: "mall",
    tier: "B+",
    lat: 29.9688,
    lng: 30.9412,
    rentPerSqmEgp: 1250,
    buyPerSqmEgp: 85000,
    footfallScore: 82,
    accessibilityScore: 88,
    competitionIndex: 68,
    revenueMultiplier: 1.18,
    idealSectors: ["fashion_retail", "casual_restaurant", "pharmacy", "beauty_salon"],
    notesAr: "يخدم طلاب الجامعات وسكان الأحياء الوسطى في 6 أكتوبر بأسعار تنافسية.",
    notesEn: "Serves university students and central October districts at moderate rents.",
  },
  {
    id: "city_scape_mall",
    nameAr: "سيتي سكيب مول - المحور المركزي",
    nameEn: "City Scape Mall - Central Axis",
    city: "october",
    type: "mall",
    tier: "B+",
    lat: 29.9614,
    lng: 30.9285,
    rentPerSqmEgp: 1200,
    buyPerSqmEgp: 82000,
    footfallScore: 81,
    accessibilityScore: 87,
    competitionIndex: 66,
    revenueMultiplier: 1.16,
    idealSectors: ["casual_restaurant", "specialty_cafe", "fashion_retail", "gym_fitness"],
    notesAr: "مركز تجاري عائلي نشط بالقرب من الحي السابع والثامن وميدان الحصري.",
    notesEn: "Active family mall near Districts 7 & 8 and Al-Hosary Square.",
  },
  {
    id: "dolphine_land",
    nameAr: "دولفين لاند مول - المحور المركزي",
    nameEn: "Dolphin Land Mall - Central Axis",
    city: "october",
    type: "mall",
    tier: "B+",
    lat: 29.9745,
    lng: 30.9478,
    rentPerSqmEgp: 1150,
    buyPerSqmEgp: 78000,
    footfallScore: 79,
    accessibilityScore: 89,
    competitionIndex: 64,
    revenueMultiplier: 1.14,
    idealSectors: ["supermarket", "pharmacy", "polyclinic", "coworking"],
    notesAr: "موقع حيوي على المحور المركزي يجمع بين التسوق اليومي والخدمات.",
    notesEn: "Busy Central Axis mall blending daily retail and outpatient services.",
  },
  {
    id: "mazar_mall",
    nameAr: "مزار مول - الشيخ زايد (الحي 16)",
    nameEn: "Mazar Mall - Sheikh Zayed Dist. 16",
    city: "zayed",
    type: "mall",
    tier: "B+",
    lat: 30.0485,
    lng: 30.9762,
    rentPerSqmEgp: 1300,
    buyPerSqmEgp: 88000,
    footfallScore: 80,
    accessibilityScore: 84,
    competitionIndex: 62,
    revenueMultiplier: 1.20,
    idealSectors: ["supermarket", "pharmacy", "bakery_pastry", "nursery_edtech"],
    notesAr: "يخدم الكثافة السكانية العالية في أحياء زايد الشمالية وبيفرلي هيلز.",
    notesEn: "Serves dense residential neighborhoods in Northern Zayed & Beverly Hills.",
  },
  {
    id: "tivoli_dome_zayed",
    nameAr: "تيفولي دوم - الشيخ زايد",
    nameEn: "Tivoli Dome - El Sheikh Zayed",
    city: "zayed",
    type: "mall",
    tier: "A",
    lat: 30.0235,
    lng: 30.9921,
    rentPerSqmEgp: 1650,
    buyPerSqmEgp: 115000,
    footfallScore: 86,
    accessibilityScore: 88,
    competitionIndex: 77,
    revenueMultiplier: 1.33,
    idealSectors: ["specialty_cafe", "casual_restaurant", "bakery_pastry"],
    notesAr: "مجمع مطاعم وكافيهات مفتوح يجذب الشباب والعائلات مساءً.",
    notesEn: "Open-air dining courtyard with strong evening youth & family traffic.",
  },
  {
    id: "west_square_beverly",
    nameAr: "ويست سكوير - بيفرلي هيلز",
    nameEn: "West Square - Beverly Hills",
    city: "zayed",
    type: "mall",
    tier: "A",
    lat: 30.0589,
    lng: 30.9632,
    rentPerSqmEgp: 1600,
    buyPerSqmEgp: 110000,
    footfallScore: 83,
    accessibilityScore: 85,
    competitionIndex: 65,
    revenueMultiplier: 1.30,
    idealSectors: ["polyclinic", "pharmacy", "beauty_salon", "specialty_cafe"],
    notesAr: "يخدم شريحة سكانية مرتفعة الدخل داخل بيفرلي هيلز والكمبوندات المجاورة.",
    notesEn: "Captive high-income residential catchment inside Beverly Hills & adjacent compounds.",
  },

  // ==================== 6TH OF OCTOBER DISTRICTS & CORRIDORS ====================
  {
    id: "oct_district_1",
    nameAr: "الحي الأول - 6 أكتوبر",
    nameEn: "1st District (Al-Hay Al-Awal) - October",
    city: "october",
    type: "district",
    tier: "A",
    lat: 29.9742,
    lng: 30.9465,
    rentPerSqmEgp: 1100,
    buyPerSqmEgp: 72000,
    footfallScore: 88,
    accessibilityScore: 91,
    competitionIndex: 79,
    revenueMultiplier: 1.22,
    idealSectors: ["pharmacy", "bakery_pastry", "casual_restaurant", "polyclinic"],
    notesAr: "حي سكني وتجاري عريق مكتمل السكان بالقرب من جامعة 6 أكتوبر وميدان الحصري.",
    notesEn: "Established, fully populated district near October 6 University & Al-Hosary.",
  },
  {
    id: "oct_district_2",
    nameAr: "الحي الثاني - 6 أكتوبر",
    nameEn: "2nd District (Al-Hay Al-Thani) - October",
    city: "october",
    type: "district",
    tier: "B+",
    lat: 29.9785,
    lng: 30.9522,
    rentPerSqmEgp: 980,
    buyPerSqmEgp: 65000,
    footfallScore: 84,
    accessibilityScore: 88,
    competitionIndex: 72,
    revenueMultiplier: 1.15,
    idealSectors: ["supermarket", "bakery_pastry", "pharmacy", "nursery_edtech"],
    notesAr: "حي عائلي هادئ بكثافة سكانية مستقرة وطلب يومي على الخدمات الأساسية.",
    notesEn: "Stable family residential district with steady daily essentials demand.",
  },
  {
    id: "oct_district_3",
    nameAr: "الحي الثالث - 6 أكتوبر",
    nameEn: "3rd District (Al-Hay Al-Thalith) - October",
    city: "october",
    type: "district",
    tier: "B+",
    lat: 29.9695,
    lng: 30.9355,
    rentPerSqmEgp: 950,
    buyPerSqmEgp: 63000,
    footfallScore: 83,
    accessibilityScore: 87,
    competitionIndex: 70,
    revenueMultiplier: 1.13,
    idealSectors: ["supermarket", "pharmacy", "casual_restaurant", "auto_care"],
    notesAr: "موقع متوسط قريب من المحور المركزي وطريق الواحات.",
    notesEn: "Central location bridging the Central Axis and Wahat Road.",
  },
  {
    id: "oct_district_4",
    nameAr: "الحي الرابع - 6 أكتوبر",
    nameEn: "4th District (Al-Hay Al-Rabea) - October",
    city: "october",
    type: "district",
    tier: "B+",
    lat: 29.9648,
    lng: 30.9310,
    rentPerSqmEgp: 920,
    buyPerSqmEgp: 61000,
    footfallScore: 81,
    accessibilityScore: 86,
    competitionIndex: 67,
    revenueMultiplier: 1.12,
    idealSectors: ["bakery_pastry", "supermarket", "pharmacy", "gym_fitness"],
    notesAr: "كثافة سكانية عالية وإيجارات معتدلة تعطي فترة استرداد سريعة.",
    notesEn: "High residential density with moderate rents enabling faster payback.",
  },
  {
    id: "oct_district_5",
    nameAr: "الحي الخامس - 6 أكتوبر",
    nameEn: "5th District - 6th of October",
    city: "october",
    type: "district",
    tier: "B",
    lat: 29.9582,
    lng: 30.9225,
    rentPerSqmEgp: 850,
    buyPerSqmEgp: 56000,
    footfallScore: 78,
    accessibilityScore: 83,
    competitionIndex: 61,
    revenueMultiplier: 1.06,
    idealSectors: ["supermarket", "bakery_pastry", "pharmacy", "nursery_edtech"],
    notesAr: "فرصة جيدة للأنشطة الخدمية اليومية بعيداً عن الإيجارات المرتفعة.",
    notesEn: "Good opportunity for daily service businesses without high mall rent overhead.",
  },
  {
    id: "oct_district_6",
    nameAr: "الحي السادس - 6 أكتوبر",
    nameEn: "6th District - 6th of October",
    city: "october",
    type: "district",
    tier: "B+",
    lat: 29.9495,
    lng: 30.9120,
    rentPerSqmEgp: 880,
    buyPerSqmEgp: 58000,
    footfallScore: 89,
    accessibilityScore: 85,
    competitionIndex: 76,
    revenueMultiplier: 1.16,
    idealSectors: ["supermarket", "bakery_pastry", "casual_restaurant", "pharmacy"],
    notesAr: "أكبر كتلة سكانية شعبية ومتوسطة في 6 أكتوبر؛ دوران سريع للبضائع.",
    notesEn: "Largest mass-market population cluster in October; high inventory turnover.",
  },
  {
    id: "oct_district_7",
    nameAr: "الحي السابع - 6 أكتوبر",
    nameEn: "7th District - 6th of October",
    city: "october",
    type: "district",
    tier: "A",
    lat: 29.9632,
    lng: 30.9418,
    rentPerSqmEgp: 1120,
    buyPerSqmEgp: 74000,
    footfallScore: 87,
    accessibilityScore: 90,
    competitionIndex: 75,
    revenueMultiplier: 1.24,
    idealSectors: ["polyclinic", "specialty_cafe", "pharmacy", "beauty_salon"],
    notesAr: "يجمع بين السكن الراقي والجامعات الخاصة (MSA وجامعة 6 أكتوبر).",
    notesEn: "Blends upscale housing with private university student traffic.",
  },
  {
    id: "oct_district_8",
    nameAr: "الحي الثامن - 6 أكتوبر",
    nameEn: "8th District - 6th of October",
    city: "october",
    type: "district",
    tier: "A",
    lat: 29.9675,
    lng: 30.9535,
    rentPerSqmEgp: 1080,
    buyPerSqmEgp: 71000,
    footfallScore: 83,
    accessibilityScore: 88,
    competitionIndex: 68,
    revenueMultiplier: 1.21,
    idealSectors: ["nursery_edtech", "supermarket", "polyclinic", "gym_fitness"],
    notesAr: "منطقة فيلات وعمارات متميزة بقوة شرائية جيدة ومنافسة متوازنة.",
    notesEn: "Upscale villa & apartment district with strong purchasing power and balanced competition.",
  },
  {
    id: "oct_industrial_zone",
    nameAr: "المنطقة الصناعية - 6 أكتوبر",
    nameEn: "Industrial Zone - 6th of October",
    city: "october",
    type: "corridor",
    tier: "B+",
    lat: 29.9325,
    lng: 30.8965,
    rentPerSqmEgp: 750,
    buyPerSqmEgp: 48000,
    footfallScore: 85,
    accessibilityScore: 84,
    competitionIndex: 55,
    revenueMultiplier: 1.14,
    idealSectors: ["casual_restaurant", "bakery_pastry", "auto_care", "pharmacy"],
    notesAr: "تجمع عشرات الآلاف من العاملين والمهندسين يومياً؛ طلب ضخم على الوجبات والخدمات.",
    notesEn: "Tens of thousands of daily factory & corporate workers; strong lunch & auto-care demand.",
  },
  {
    id: "al_hosary_sq",
    nameAr: "ميدان الحصري والمحور المركزي",
    nameEn: "Al-Hosary Square & Central Axis",
    city: "october",
    type: "corridor",
    tier: "A+",
    lat: 29.9726,
    lng: 30.9439,
    rentPerSqmEgp: 1650,
    buyPerSqmEgp: 115000,
    footfallScore: 96,
    accessibilityScore: 95,
    competitionIndex: 90,
    revenueMultiplier: 1.44,
    idealSectors: ["casual_restaurant", "specialty_cafe", "pharmacy", "fashion_retail"],
    notesAr: "قلب الحركة النابض في 6 أكتوبر طوال 24 ساعة؛ أعلى ترافيك مشاة وسيارات.",
    notesEn: "24/7 commercial heart of 6th of October; highest pedestrian & transit volume.",
  },
  {
    id: "west_somid",
    nameAr: "غرب سوميد - 6 أكتوبر",
    nameEn: "West Somid - 6th of October",
    city: "october",
    type: "district",
    tier: "A+",
    lat: 29.9942,
    lng: 30.9615,
    rentPerSqmEgp: 1350,
    buyPerSqmEgp: 92000,
    footfallScore: 76,
    accessibilityScore: 86,
    competitionIndex: 54,
    revenueMultiplier: 1.28,
    idealSectors: ["polyclinic", "beauty_salon", "nursery_edtech", "specialty_cafe"],
    notesAr: "أرقى مناطق الفيلات في 6 أكتوبر؛ عملاء ذوو إنفاق مرتفع ومنافسة محدودة.",
    notesEn: "Most affluent villa neighborhood in October; high-ticket clientele with low saturation.",
  },
  {
    id: "motamayez_dist",
    nameAr: "الحي المتميز - 6 أكتوبر",
    nameEn: "Al-Motamayez District - October",
    city: "october",
    type: "district",
    tier: "A",
    lat: 29.9915,
    lng: 30.9852,
    rentPerSqmEgp: 1300,
    buyPerSqmEgp: 89000,
    footfallScore: 82,
    accessibilityScore: 90,
    competitionIndex: 66,
    revenueMultiplier: 1.26,
    idealSectors: ["specialty_cafe", "polyclinic", "gym_fitness", "supermarket"],
    notesAr: "موقع استراتيجي على محور 26 يوليو بجوار جامعة مصر للعلوم والتكنولوجيا.",
    notesEn: "Strategic location on 26th of July Corridor adjacent to MUST University.",
  },
  {
    id: "touristic_villages",
    nameAr: "القرى السياحية (الأولى إلى السادسة)",
    nameEn: "Touristic Villages (1st to 6th)",
    city: "october",
    type: "district",
    tier: "A",
    lat: 30.0025,
    lng: 30.9885,
    rentPerSqmEgp: 1250,
    buyPerSqmEgp: 86000,
    footfallScore: 78,
    accessibilityScore: 88,
    competitionIndex: 58,
    revenueMultiplier: 1.23,
    idealSectors: ["supermarket", "pharmacy", "bakery_pastry", "nursery_edtech"],
    notesAr: "تجمعات سكنية راقية تفتقر لبعض الخدمات اليومية القريبة.",
    notesEn: "Upscale gated communities with underserved daily convenience retail.",
  },
  {
    id: "palm_hills_october_gate",
    nameAr: "منطقة بالم هيلز وجزيرة بلازا",
    nameEn: "Palm Hills October & Gezira Plaza",
    city: "october",
    type: "corridor",
    tier: "A+",
    lat: 30.0112,
    lng: 31.0115,
    rentPerSqmEgp: 1750,
    buyPerSqmEgp: 122000,
    footfallScore: 84,
    accessibilityScore: 89,
    competitionIndex: 64,
    revenueMultiplier: 1.40,
    idealSectors: ["specialty_cafe", "polyclinic", "beauty_salon", "gym_fitness"],
    notesAr: "يخدم سكان بالم هيلز ونيو جيزة بقوة شرائية فائقة.",
    notesEn: "Serves Palm Hills and New Giza residents with top-tier spending power.",
  },
  {
    id: "hadayek_october_axis",
    nameAr: "حدائق أكتوبر - شارع النوادي",
    nameEn: "Hadayek October - Clubs Street",
    city: "october",
    type: "district",
    tier: "B+",
    lat: 29.9385,
    lng: 31.0245,
    rentPerSqmEgp: 820,
    buyPerSqmEgp: 54000,
    footfallScore: 85,
    accessibilityScore: 82,
    competitionIndex: 59,
    revenueMultiplier: 1.15,
    idealSectors: ["supermarket", "pharmacy", "bakery_pastry", "nursery_edtech"],
    notesAr: "منطقة توسع عمراني متسارعة جداً مع نمو سكاني سنوي مرتفع.",
    notesEn: "Fast-growing residential expansion zone with surging annual occupancy.",
  },
  {
    id: "wahat_road_axis",
    nameAr: "محور طريق الواحات التجاري",
    nameEn: "Wahat Road Commercial Corridor",
    city: "october",
    type: "corridor",
    tier: "A",
    lat: 29.9665,
    lng: 30.9920,
    rentPerSqmEgp: 1350,
    buyPerSqmEgp: 94000,
    footfallScore: 86,
    accessibilityScore: 92,
    competitionIndex: 69,
    revenueMultiplier: 1.27,
    idealSectors: ["auto_care", "casual_restaurant", "specialty_cafe", "coworking"],
    notesAr: "شريان مروري رئيسي يربط أكتوبر بالفيوم والدائري الأوسطي.",
    notesEn: "Major arterial highway linking October to Fayoum Rd and Middle Ring Road.",
  },
  {
    id: "gamal_abdelnasser_axis",
    nameAr: "محور جمال عبد الناصر - أكتوبر",
    nameEn: "Gamal Abdel Nasser Axis - October",
    city: "october",
    type: "corridor",
    tier: "A",
    lat: 29.9845,
    lng: 30.9580,
    rentPerSqmEgp: 1280,
    buyPerSqmEgp: 87000,
    footfallScore: 85,
    accessibilityScore: 90,
    competitionIndex: 71,
    revenueMultiplier: 1.24,
    idealSectors: ["bakery_pastry", "casual_restaurant", "pharmacy", "supermarket"],
    notesAr: "يربط ميدان جهينة بالأحياء السكنية من الأول للثامن ويشهد حركة سيارات كثيفة.",
    notesEn: "Connects Juhayna Sq to Districts 1–8 with high daily commuter visibility.",
  },

  // ==================== EL SHEIKH ZAYED DISTRICTS & CORRIDORS ====================
  {
    id: "zayed_dist_1",
    nameAr: "الحي الأول - الشيخ زايد",
    nameEn: "1st District - El Sheikh Zayed",
    city: "zayed",
    type: "district",
    tier: "A",
    lat: 30.0285,
    lng: 30.9965,
    rentPerSqmEgp: 1380,
    buyPerSqmEgp: 95000,
    footfallScore: 85,
    accessibilityScore: 90,
    competitionIndex: 73,
    revenueMultiplier: 1.28,
    idealSectors: ["pharmacy", "bakery_pastry", "polyclinic", "specialty_cafe"],
    notesAr: "موقع مركزي في زايد قريب من المحور وأركان بلازا.",
    notesEn: "Central Zayed neighborhood walking distance from the Corridor and Arkan.",
  },
  {
    id: "zayed_dist_2",
    nameAr: "الحي الثاني - الشيخ زايد",
    nameEn: "2nd District - El Sheikh Zayed",
    city: "zayed",
    type: "district",
    tier: "A",
    lat: 30.0325,
    lng: 31.0025,
    rentPerSqmEgp: 1320,
    buyPerSqmEgp: 91000,
    footfallScore: 83,
    accessibilityScore: 88,
    competitionIndex: 69,
    revenueMultiplier: 1.25,
    idealSectors: ["supermarket", "bakery_pastry", "nursery_edtech", "pharmacy"],
    notesAr: "حي سكني راقٍ مكتمل الخدمات مع طلب مستمر من العائلات.",
    notesEn: "Well-established upscale residential district with consistent family spending.",
  },
  {
    id: "zayed_dist_3",
    nameAr: "الحي الثالث - الشيخ زايد",
    nameEn: "3rd District - El Sheikh Zayed",
    city: "zayed",
    type: "district",
    tier: "B+",
    lat: 30.0365,
    lng: 31.0080,
    rentPerSqmEgp: 1180,
    buyPerSqmEgp: 81000,
    footfallScore: 81,
    accessibilityScore: 86,
    competitionIndex: 65,
    revenueMultiplier: 1.20,
    idealSectors: ["supermarket", "pharmacy", "gym_fitness", "beauty_salon"],
    notesAr: "توازن ممتاز بين الإيجار المعتدل والقوة الشرائية لسكان الشيخ زايد.",
    notesEn: "Strong balance between moderate rent and Sheikh Zayed purchasing power.",
  },
  {
    id: "zayed_dist_4",
    nameAr: "الحي الرابع - الشيخ زايد",
    nameEn: "4th District - El Sheikh Zayed",
    city: "zayed",
    type: "district",
    tier: "A",
    lat: 30.0340,
    lng: 30.9915,
    rentPerSqmEgp: 1350,
    buyPerSqmEgp: 93000,
    footfallScore: 82,
    accessibilityScore: 87,
    competitionIndex: 64,
    revenueMultiplier: 1.26,
    idealSectors: ["polyclinic", "nursery_edtech", "specialty_cafe", "beauty_salon"],
    notesAr: "يضم تجمعات فيلات متميزة وهدوء سكني مناسب للعيادات ومراكز التجميل.",
    notesEn: "Quiet villa clusters ideal for specialized clinics and aesthetic centers.",
  },
  {
    id: "zayed_dist_7",
    nameAr: "الحي السابع - الشيخ زايد",
    nameEn: "7th District - El Sheikh Zayed",
    city: "zayed",
    type: "district",
    tier: "A",
    lat: 30.0298,
    lng: 30.9845,
    rentPerSqmEgp: 1300,
    buyPerSqmEgp: 89000,
    footfallScore: 84,
    accessibilityScore: 89,
    competitionIndex: 68,
    revenueMultiplier: 1.24,
    idealSectors: ["specialty_cafe", "casual_restaurant", "pharmacy", "supermarket"],
    notesAr: "قريب من مول العرب ومحور البستان ويشهد حركة تجارية نشطة.",
    notesEn: "Close to Mall of Arabia & Al-Bostan Axis with lively commercial activity.",
  },
  {
    id: "zayed_dist_8",
    nameAr: "الحي الثامن - الشيخ زايد",
    nameEn: "8th District - El Sheikh Zayed",
    city: "zayed",
    type: "district",
    tier: "A",
    lat: 30.0378,
    lng: 30.9810,
    rentPerSqmEgp: 1280,
    buyPerSqmEgp: 88000,
    footfallScore: 82,
    accessibilityScore: 87,
    competitionIndex: 63,
    revenueMultiplier: 1.23,
    idealSectors: ["nursery_edtech", "supermarket", "bakery_pastry", "polyclinic"],
    notesAr: "منطقة فيلات راقية بجوار النادي الأهلي فرع الشيخ زايد.",
    notesEn: "Upscale villa zone adjacent to Al Ahly Club Sheikh Zayed branch.",
  },
  {
    id: "zayed_dist_9",
    nameAr: "الحي التاسع - الشيخ زايد",
    nameEn: "9th District - El Sheikh Zayed",
    city: "zayed",
    type: "district",
    tier: "A",
    lat: 30.0435,
    lng: 30.9885,
    rentPerSqmEgp: 1260,
    buyPerSqmEgp: 86000,
    footfallScore: 81,
    accessibilityScore: 86,
    competitionIndex: 61,
    revenueMultiplier: 1.22,
    idealSectors: ["supermarket", "pharmacy", "gym_fitness", "beauty_salon"],
    notesAr: "حي سكني راقٍ يشهد طلباً مرتفعاً على خدمات اللياقة والعناية الشخصية.",
    notesEn: "Affluent residential district with strong demand for wellness & grooming.",
  },
  {
    id: "zayed_dist_11",
    nameAr: "الحي الحادي عشر - الشيخ زايد",
    nameEn: "11th District - El Sheikh Zayed",
    city: "zayed",
    type: "district",
    tier: "B+",
    lat: 30.0492,
    lng: 30.9965,
    rentPerSqmEgp: 1050,
    buyPerSqmEgp: 72000,
    footfallScore: 86,
    accessibilityScore: 85,
    competitionIndex: 72,
    revenueMultiplier: 1.18,
    idealSectors: ["supermarket", "bakery_pastry", "casual_restaurant", "pharmacy"],
    notesAr: "كثافة سكانية عالية جداً في زايد؛ مناسب للمشروعات ذات الدوران السريع.",
    notesEn: "High-density Zayed neighborhood ideal for high-turnover daily retail.",
  },
  {
    id: "zayed_dist_13",
    nameAr: "الحي الثالث عشر - الشيخ زايد",
    nameEn: "13th District - El Sheikh Zayed",
    city: "zayed",
    type: "district",
    tier: "B+",
    lat: 30.0535,
    lng: 30.9910,
    rentPerSqmEgp: 1020,
    buyPerSqmEgp: 70000,
    footfallScore: 84,
    accessibilityScore: 84,
    competitionIndex: 68,
    revenueMultiplier: 1.16,
    idealSectors: ["bakery_pastry", "supermarket", "pharmacy", "auto_care"],
    notesAr: "موقع حيوي يخدم سكان شمال زايد بتكلفة تشغيلية معقولة.",
    notesEn: "Lively northern Zayed hub with reasonable operating overhead.",
  },
  {
    id: "zayed_dist_16",
    nameAr: "الحي السادس عشر - الشيخ زايد",
    nameEn: "16th District - El Sheikh Zayed",
    city: "zayed",
    type: "district",
    tier: "A",
    lat: 30.0472,
    lng: 30.9745,
    rentPerSqmEgp: 1290,
    buyPerSqmEgp: 89000,
    footfallScore: 83,
    accessibilityScore: 86,
    competitionIndex: 64,
    revenueMultiplier: 1.24,
    idealSectors: ["specialty_cafe", "polyclinic", "nursery_edtech", "supermarket"],
    notesAr: "يتوسط كمبوندات زايد الكبرى ويتمتع بقوة شرائية ممتازة.",
    notesEn: "Surrounded by major Zayed compounds with strong household purchasing power.",
  },
  {
    id: "al_bostan_street",
    nameAr: "شارع البستان التجاري - الشيخ زايد",
    nameEn: "Al-Bostan Commercial Street - Zayed",
    city: "zayed",
    type: "corridor",
    tier: "A+",
    lat: 30.0268,
    lng: 30.9942,
    rentPerSqmEgp: 1620,
    buyPerSqmEgp: 112000,
    footfallScore: 91,
    accessibilityScore: 92,
    competitionIndex: 81,
    revenueMultiplier: 1.38,
    idealSectors: ["casual_restaurant", "specialty_cafe", "bakery_pastry", "pharmacy"],
    notesAr: "أشهر شارع تجاري مفتوح في الشيخ زايد بحركة مشاة وسيارات طوال اليوم.",
    notesEn: "Most famous high-street commercial strip in Sheikh Zayed with all-day traffic.",
  },
  {
    id: "nozha_street_zayed",
    nameAr: "شارع النزهة - الشيخ زايد",
    nameEn: "Al-Nozha Street - El Sheikh Zayed",
    city: "zayed",
    type: "corridor",
    tier: "A",
    lat: 30.0412,
    lng: 30.9948,
    rentPerSqmEgp: 1420,
    buyPerSqmEgp: 98000,
    footfallScore: 87,
    accessibilityScore: 89,
    competitionIndex: 74,
    revenueMultiplier: 1.30,
    idealSectors: ["specialty_cafe", "casual_restaurant", "beauty_salon", "fashion_retail"],
    notesAr: "محور تجاري نشط يربط أحياء زايد الوسطى والشمالية.",
    notesEn: "Active commercial boulevard linking central and northern Zayed districts.",
  },
  {
    id: "dahshour_link_axis",
    nameAr: "محور وصلة دهشور التجاري",
    nameEn: "Dahshour Link Commercial Corridor",
    city: "zayed",
    type: "corridor",
    tier: "A+",
    lat: 30.0355,
    lng: 30.9685,
    rentPerSqmEgp: 1580,
    buyPerSqmEgp: 108000,
    footfallScore: 89,
    accessibilityScore: 94,
    competitionIndex: 72,
    revenueMultiplier: 1.35,
    idealSectors: ["auto_care", "casual_restaurant", "specialty_cafe", "supermarket"],
    notesAr: "الشريان الرابط بين زايد وأكتوبر وطريق الواحات؛ رؤية ممتازة للعلامات التجارية.",
    notesEn: "Primary artery linking Zayed, October, and Wahat Rd; unmatched brand visibility.",
  },
  {
    id: "new_zayed_green_belt",
    nameAr: "زايد الجديدة - الحزام الأخضر",
    nameEn: "New Zayed - Green Belt Corridor",
    city: "zayed",
    type: "corridor",
    tier: "A",
    lat: 30.0685,
    lng: 30.9380,
    rentPerSqmEgp: 1200,
    buyPerSqmEgp: 84000,
    footfallScore: 74,
    accessibilityScore: 85,
    competitionIndex: 42,
    revenueMultiplier: 1.25,
    idealSectors: ["supermarket", "pharmacy", "nursery_edtech", "specialty_cafe"],
    notesAr: "فرصة استثمارية مبكرة (First-Mover Advantage) في أسرع مناطق التوسع الراقي.",
    notesEn: "Prime first-mover opportunity in West Cairo's fastest-growing luxury zone.",
  },
];

export const COMPETITORS: CompetitorMarker[] = [
  {
    id: "comp_1",
    nameAr: "ستاربكس - أركان بلازا",
    nameEn: "Starbucks - Arkan Plaza",
    sectorId: "specialty_cafe",
    locationId: "arkan_plaza",
    lat: 30.0213,
    lng: 31.0036,
    priceTier: "$$$",
    strengthAr: "قوة العلامة التجارية وموقع واجهة رئيسية",
    strengthEn: "Global brand equity & prime frontage",
  },
  {
    id: "comp_2",
    nameAr: "30 نورث كوفي - بارك ستريت",
    nameEn: "30 North Coffee - Park Street",
    sectorId: "specialty_cafe",
    locationId: "park_street",
    lat: 30.0198,
    lng: 31.0017,
    priceTier: "$$$",
    strengthAr: "قهوة مختصة عالية الجودة وجمهور شركات",
    strengthEn: "Artisan specialty coffee & corporate crowd",
  },
  {
    id: "comp_3",
    nameAr: "بافلو برجر - ميدان الحصري",
    nameEn: "Buffalo Burger - Al-Hosary",
    sectorId: "casual_restaurant",
    locationId: "al_hosary_sq",
    lat: 29.9731,
    lng: 30.9444,
    priceTier: "$$",
    strengthAr: "توصيل سريع وإقبال طلابي واسع",
    strengthEn: "High delivery volume & student appeal",
  },
  {
    id: "comp_4",
    nameAr: "تسيباس حلواني - شارع البستان",
    nameEn: "Tseppas Patisserie - Al-Bostan",
    sectorId: "bakery_pastry",
    locationId: "al_bostan_street",
    lat: 30.0272,
    lng: 30.9948,
    priceTier: "$$",
    strengthAr: "تنوع المنتجات وسمعة عائلية قوية",
    strengthEn: "Wide product range & family loyalty",
  },
  {
    id: "comp_5",
    nameAr: "صيدليات العزبي - مول العرب",
    nameEn: "El Ezaby Pharmacy - Mall of Arabia",
    sectorId: "pharmacy",
    locationId: "mall_of_arabia",
    lat: 30.0079,
    lng: 30.9742,
    priceTier: "$$",
    strengthAr: "توافر الأدوية المستوردة والتأمين الطبي",
    strengthEn: "Broad inventory & medical insurance network",
  },
  {
    id: "comp_6",
    nameAr: "سعودي ماركت - الشيخ زايد",
    nameEn: "Seoudi Supermarket - Sheikh Zayed",
    sectorId: "supermarket",
    locationId: "zayed_dist_2",
    lat: 30.0329,
    lng: 31.0031,
    priceTier: "$$$",
    strengthAr: "تجربة تسوق راقية وجودة منتجات طازجة",
    strengthEn: "Premium grocery experience & fresh produce",
  },
  {
    id: "comp_7",
    nameAr: "غولدز جيم - بيفرلي هيلز",
    nameEn: "Gold's Gym - Beverly Hills",
    sectorId: "gym_fitness",
    locationId: "west_square_beverly",
    lat: 30.0593,
    lng: 30.9638,
    priceTier: "$$$",
    strengthAr: "تجهيزات متكاملة واشتراكات سنوية",
    strengthEn: "Full-scale facility & annual memberships",
  },
  {
    id: "comp_8",
    nameAr: "ذا ورك سبيس - كابيتال بيزنس بارك",
    nameEn: "The Workspace - Capital Business Park",
    sectorId: "coworking",
    locationId: "capital_business_park",
    lat: 30.0251,
    lng: 31.0129,
    priceTier: "$$$",
    strengthAr: "قاعات اجتماعات مجهزة وموقع شركات",
    strengthEn: "Executive meeting rooms & B2B proximity",
  },
];

export const COMMERCIAL_UNITS: CommercialUnit[] = [
  {
    id: "unit_1",
    titleAr: "محل تجاري واجهة 90م² - شارع البستان",
    titleEn: "90m² Ground Retail Frontage - Al-Bostan St.",
    locationId: "al_bostan_street",
    dealType: "rent",
    areaSqm: 90,
    monthlyRentEgp: 145000,
    finishingAr: "تشطيب سوبر لوكس + واجهة زجاجية",
    finishingEn: "Super Lux finished + glass facade",
    lat: 30.0265,
    lng: 30.9939,
  },
  {
    id: "unit_2",
    titleAr: "وحدة تجارية 110م² - الحي السابع أكتوبر",
    titleEn: "110m² Commercial Unit - 7th District October",
    locationId: "oct_district_7",
    dealType: "rent",
    areaSqm: 110,
    monthlyRentEgp: 122000,
    finishingAr: "نصف تشطيب مع تراس خارجي 35م²",
    finishingEn: "Core & Shell + 35m² outdoor terrace",
    lat: 29.9636,
    lng: 30.9422,
  },
  {
    id: "unit_3",
    titleAr: "مقر عيادة / مكتب إداري 135م² - بارك ستريت",
    titleEn: "135m² Medical / Admin Suite - Park Street",
    locationId: "park_street",
    dealType: "buy",
    areaSqm: 135,
    totalPriceEgp: 19800000,
    finishingAr: "تشطيب كامل بالتكييف المركزي",
    finishingEn: "Fully finished with central HVAC",
    lat: 30.0192,
    lng: 31.0008,
  },
  {
    id: "unit_4",
    titleAr: "معرض تجاري 150م² - محور جمال عبد الناصر",
    titleEn: "150m² Street Showroom - Gamal Abdel Nasser Axis",
    locationId: "gamal_abdelnasser_axis",
    dealType: "rent",
    areaSqm: 150,
    monthlyRentEgp: 185000,
    finishingAr: "واجهة مزدوجة ومواقف سيارات أمامية",
    finishingEn: "Double frontage with dedicated front parking",
    lat: 29.9849,
    lng: 30.9585,
  },
  {
    id: "unit_5",
    titleAr: "وحدة تجارية 85م² - مزار مول الشيخ زايد",
    titleEn: "85m² Mall Unit - Mazar Mall Sheikh Zayed",
    locationId: "mazar_mall",
    dealType: "buy",
    areaSqm: 85,
    totalPriceEgp: 7480000,
    finishingAr: "استلام فوري - دور أرضي",
    finishingEn: "Immediate delivery - Ground floor",
    lat: 30.0488,
    lng: 30.9766,
  },
  {
    id: "unit_6",
    titleAr: "محل تجاري 95م² - الحي الأول 6 أكتوبر",
    titleEn: "95m² High-Traffic Shop - 1st District October",
    locationId: "oct_district_1",
    dealType: "rent",
    areaSqm: 95,
    monthlyRentEgp: 104000,
    finishingAr: "تشطيب كامل جاهز للتشغيل",
    finishingEn: "Turnkey finished & ready to operate",
    lat: 29.9746,
    lng: 30.9469,
  },
];

// Deterministic Financial & Location Scoring Engine (Zero Hallucination)
export function calculateFeasibility(input: FeasibilityInput): FeasibilityResult {
  const sector = SECTORS.find((s) => s.id === input.sectorId) || SECTORS[0];
  const location = LOCATIONS.find((l) => l.id === input.locationId) || LOCATIONS[0];

  const area = Math.max(6, Number(input.areaSqm) || sector.recommendedAreaSqm);
  const initialCapexEgp = Math.round(
    area * sector.fitoutPerSqmEgp + sector.equipmentCostEgp + sector.licensingAndWorkingCapEgp
  );

  const monthlyRentEgp =
    input.dealType === "rent" ? Math.round(area * location.rentPerSqmEgp) : 0;

  const propertyAcquisitionOrDepositEgp =
    input.dealType === "buy"
      ? Math.round(area * location.buyPerSqmEgp)
      : Math.round(monthlyRentEgp * 3); // 3 months security & advance deposit

  const totalStartupCostEgp = initialCapexEgp + propertyAcquisitionOrDepositEgp;
  const budgetGapEgp = Math.round(input.budgetEgp - totalStartupCostEgp);

  // Scale revenue by area ratio (dampened with square root) and location multiplier
  const areaScale = Math.pow(area / sector.recommendedAreaSqm, 0.55);
  const sectorMatchBonus = location.idealSectors.includes(sector.id) ? 1.08 : 0.96;
  const expectedMonthlyRevenueEgp = Math.round(
    sector.baseMonthlyRevenueEgp * areaScale * location.revenueMultiplier * sectorMatchBonus
  );

  const grossProfitEgp = Math.round(expectedMonthlyRevenueEgp * sector.grossMarginRatio);
  const cogsEgp = expectedMonthlyRevenueEgp - grossProfitEgp;

  const totalMonthlyPayrollEgp = input.customStaff.reduce(
    (sum, role) => sum + Math.max(0, role.count) * Math.max(0, role.monthlySalaryEgp),
    0
  );

  const utilitiesAndMarketingEgp = Math.round(
    expectedMonthlyRevenueEgp * sector.utilitiesAndMarketingRatio
  );

  const totalMonthlyOpexEgp =
    monthlyRentEgp +
    totalMonthlyPayrollEgp +
    utilitiesAndMarketingEgp +
    Math.max(0, input.extraMonthlyExpensesEgp);

  const netMonthlyProfitEgp = grossProfitEgp - totalMonthlyOpexEgp;
  const annualNetProfitEgp = netMonthlyProfitEgp * 12;

  const breakEvenMonths =
    netMonthlyProfitEgp > 0
      ? Number((totalStartupCostEgp / netMonthlyProfitEgp).toFixed(1))
      : null;

  const annualRoiPercent =
    totalStartupCostEgp > 0
      ? Number(((annualNetProfitEgp / totalStartupCostEgp) * 100).toFixed(1))
      : 0;

  const idealBonus = location.idealSectors.includes(sector.id) ? 10 : 0;
  const locationFitScore = Math.min(
    99,
    Math.max(
      40,
      Math.round(
        location.footfallScore * 0.4 +
          location.accessibilityScore * 0.3 +
          (100 - location.competitionIndex) * 0.2 +
          idealBonus
      )
    )
  );

  let verdict: "GO" | "REVISE" | "HIGH_RISK" = "GO";
  if (netMonthlyProfitEgp <= 0 || budgetGapEgp < -totalStartupCostEgp * 0.25) {
    verdict = "HIGH_RISK";
  } else if (budgetGapEgp < 0 || (breakEvenMonths !== null && breakEvenMonths > 28)) {
    verdict = "REVISE";
  }

  return {
    sector,
    location,
    initialCapexEgp,
    propertyAcquisitionOrDepositEgp,
    totalStartupCostEgp,
    budgetGapEgp,
    expectedMonthlyRevenueEgp,
    cogsEgp,
    grossProfitEgp,
    monthlyRentEgp,
    totalMonthlyPayrollEgp,
    utilitiesAndMarketingEgp,
    totalMonthlyOpexEgp,
    netMonthlyProfitEgp,
    annualNetProfitEgp,
    breakEvenMonths,
    annualRoiPercent,
    locationFitScore,
    verdict,
  };
}

// Haversine distance in km between two locations
export function getDistanceKm(locA: CommercialLocation, locB: CommercialLocation): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(locB.lat - locA.lat);
  const dLng = toRad(locB.lng - locA.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(locA.lat)) *
      Math.cos(toRad(locB.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}
