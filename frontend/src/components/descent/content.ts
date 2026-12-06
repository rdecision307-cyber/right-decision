/**
 * RIGHT DECISION — "The Decision Descent"
 * Chapter content.
 *
 * Every chapter maps to a real part of the Decision Twin data model
 * (see `DecisionTwin` / `Decision` in `src/lib/decisions.ts`). The visual
 * scene is a *conceptual* model of that structure. It deliberately contains
 * no numbers, scores, counts or results, so nothing here can be mistaken
 * for product output.
 *
 * Arabic copy is authored natively (not machine-translated from English).
 */

export type Language = "en" | "ar";

export interface Bi {
  en: string;
  ar: string;
}

export type LegendKey =
  | "hard"
  | "soft"
  | "alternative"
  | "criterion"
  | "verified"
  | "unverified"
  | "challenged"
  | "challenge"
  | "mitigation"
  | "baseline"
  | "simulated"
  | "expected"
  | "actual";

export interface LegendItem {
  key: LegendKey;
  label: Bi;
}

export interface DescentChapter {
  id: string;
  /** Short label used by the progress rail. */
  rail: Bi;
  /** e.g. "01 — OBJECTIVES & CONSTRAINTS" */
  eyebrow: Bi;
  title: Bi;
  body: Bi;
  /** Real schema vocabulary shown as chips. */
  schema: Bi[];
  legend: LegendItem[];
}

export const CHAPTER_COUNT = 7;

/**
 * Which side of the screen the 3D structure sits on, per chapter.
 * +1 = inline-end (right in LTR, left in RTL), -1 = inline-start.
 * Text always takes the opposite side, so the layout is mirrored
 * automatically for Arabic instead of being a flipped afterthought.
 */
export const STRUCTURE_SIDES = [1, -1, 1, -1, 1, -1, 1] as const;

export const HERO = {
  kicker: { en: "DATA · LOCATION · SUCCESS", ar: "بيانات · موقع · نجاح" } satisfies Bi,
  lines: {
    en: ["Great decisions", "aren’t guessed.", "They’re built."],
    ar: ["القرارات العظيمة", "لا تُخمَّن،", "بل تُبنى."],
  },
  body: {
    en: "RIGHT DECISION turns a business question into a Decision Twin: objectives, constraints, alternatives, evidence and risk, held together in one living model.",
    ar: "يحوّل «القرار الصائب» سؤالك التجاري إلى توأم قرار رقمي: أهداف وقيود وبدائل وأدلة ومخاطر، مجتمعة في نموذج واحد حيّ.",
  } satisfies Bi,
  ctaPrimary: { en: "Start Your Decision", ar: "ابدأ قرارك الآن" } satisfies Bi,
  ctaSecondary: { en: "Descend into the Twin", ar: "انزل إلى التوأم" } satisfies Bi,
  scrollHint: { en: "Scroll to descend", ar: "مرّر للنزول" } satisfies Bi,
};

export const CHAPTERS: DescentChapter[] = [
  {
    id: "question",
    rail: { en: "Question", ar: "السؤال" },
    eyebrow: { en: "THE QUESTION", ar: "السؤال" },
    title: { en: "Every decision begins as noise.", ar: "كل قرار يبدأ ضجيجًا." },
    body: HERO.body,
    schema: [],
    legend: [],
  },
  {
    id: "objectives",
    rail: { en: "Objectives", ar: "الأهداف" },
    eyebrow: { en: "01 — OBJECTIVES & CONSTRAINTS", ar: "01 — الأهداف والقيود" },
    title: {
      en: "Draw the boundaries before you draw conclusions.",
      ar: "ارسم الحدود قبل أن ترسم الاستنتاجات.",
    },
    body: {
      en: "Write down what you want to achieve. Then mark every constraint as hard or soft, so the limits of the decision are explicit from the first step.",
      ar: "دوّن ما تريد تحقيقه، ثم صنّف كل قيد على أنه صارم أو مرن، لتكون حدود القرار واضحة منذ الخطوة الأولى.",
    },
    schema: [
      { en: "objectives", ar: "الأهداف" },
      { en: "constraints · hard / soft", ar: "القيود · صارم / مرن" },
    ],
    legend: [
      { key: "hard", label: { en: "Hard constraint", ar: "قيد صارم" } },
      { key: "soft", label: { en: "Soft constraint", ar: "قيد مرن" } },
    ],
  },
  {
    id: "alternatives",
    rail: { en: "Alternatives", ar: "البدائل" },
    eyebrow: { en: "02 — ALTERNATIVES", ar: "02 — البدائل" },
    title: {
      en: "Put every option on the same table.",
      ar: "ضع كل الخيارات على الطاولة نفسها.",
    },
    body: {
      en: "Define each alternative, weigh the criteria that matter, and rate every option against them, with the rationale recorded beside each rating.",
      ar: "عرّف كل بديل، وزِن المعايير التي تهمّك، وقيّم كل خيار وفقها، مع تسجيل مبررات كل تقييم بجواره.",
    },
    schema: [
      { en: "alternatives", ar: "البدائل" },
      { en: "criteria · weights", ar: "المعايير · الأوزان" },
      { en: "ratings · rationales", ar: "التقييمات · المبررات" },
    ],
    legend: [
      { key: "alternative", label: { en: "Alternative", ar: "بديل" } },
      { key: "criterion", label: { en: "Criterion", ar: "معيار" } },
    ],
  },
  {
    id: "evidence",
    rail: { en: "Evidence", ar: "الأدلة" },
    eyebrow: { en: "03 — EVIDENCE & ASSUMPTIONS", ar: "03 — الأدلة والافتراضات" },
    title: {
      en: "Separate what you know from what you assume.",
      ar: "افصل ما تعرفه عمّا تفترضه.",
    },
    body: {
      en: "Every assumption is tracked as verified, unverified or challenged. Every piece of evidence keeps its source, its type and its reliability.",
      ar: "كل افتراض يُتتبَّع بحالته: موثَّق أو غير موثَّق أو محل تحدٍّ. وكل دليل يحتفظ بمصدره ونوعه ودرجة موثوقيته.",
    },
    schema: [
      { en: "assumptions · verified / unverified / challenged", ar: "الافتراضات · موثَّق / غير موثَّق / محل تحدٍّ" },
      { en: "evidence · source · reliability", ar: "الأدلة · المصدر · الموثوقية" },
    ],
    legend: [
      { key: "verified", label: { en: "Verified", ar: "موثَّق" } },
      { key: "unverified", label: { en: "Unverified", ar: "غير موثَّق" } },
      { key: "challenged", label: { en: "Challenged", ar: "محل تحدٍّ" } },
    ],
  },
  {
    id: "risk",
    rail: { en: "Risk", ar: "المخاطر" },
    eyebrow: { en: "04 — RISK & RED TEAM", ar: "04 — المخاطر والفريق الأحمر" },
    title: {
      en: "Attack your own plan before reality does.",
      ar: "اهاجم خطتك قبل أن يفعلها الواقع.",
    },
    body: {
      en: "Risks carry a severity, a likelihood and a mitigation. Red-team challenges point at the weak spots in a recommendation.",
      ar: "لكل خطر شدّته واحتماليته وخطة تخفيفه، وتشير تحديات الفريق الأحمر (Red Team) إلى نقاط الضعف في أي توصية.",
    },
    schema: [
      { en: "risks · severity × likelihood", ar: "المخاطر · الشدة × الاحتمالية" },
      { en: "mitigation", ar: "خطة التخفيف" },
      { en: "red-team challenges", ar: "تحديات الفريق الأحمر" },
    ],
    legend: [
      { key: "challenge", label: { en: "Red-team challenge", ar: "تحدٍّ من الفريق الأحمر" } },
      { key: "mitigation", label: { en: "Mitigation", ar: "خطة تخفيف" } },
    ],
  },
  {
    id: "simulation",
    rail: { en: "Simulation", ar: "المحاكاة" },
    eyebrow: { en: "05 — SIMULATION", ar: "05 — المحاكاة" },
    title: {
      en: "Change the weights. See if the answer holds.",
      ar: "غيّر الأوزان. وانظر إن كانت الإجابة تصمد.",
    },
    body: {
      en: "Saved scenarios override the criteria weights and compare the baseline winner with the simulated one, so you can see whether the recommendation actually changes.",
      ar: "تُعدّل السيناريوهات المحفوظة أوزان المعايير وتقارن الفائز الأساسي بالفائز في المحاكاة، لترى هل تتغيّر التوصية فعلًا.",
    },
    schema: [
      { en: "scenarios · weight overrides", ar: "السيناريوهات · تعديل الأوزان" },
      { en: "baseline vs simulated", ar: "الأساسي مقابل المحاكاة" },
    ],
    legend: [
      { key: "baseline", label: { en: "Baseline", ar: "الأساسي" } },
      { key: "simulated", label: { en: "Simulated scenario", ar: "سيناريو المحاكاة" } },
    ],
  },
  {
    id: "outcome",
    rail: { en: "Outcome", ar: "النتيجة" },
    eyebrow: { en: "06 — OUTCOME & MEMORY", ar: "06 — النتيجة والذاكرة" },
    title: { en: "Close the loop.", ar: "أغلق الحلقة." },
    body: {
      en: "Record what you expected, what actually happened and what you learned. Every decision keeps its own history.",
      ar: "سجّل ما توقعته وما حدث فعلًا وما تعلّمته. وكل قرار يحتفظ بتاريخه الخاص.",
    },
    schema: [
      { en: "outcome · expected vs actual", ar: "النتيجة · المتوقع مقابل الفعلي" },
      { en: "lessons learned", ar: "الدروس المستفادة" },
      { en: "history", ar: "السجل" },
    ],
    legend: [
      { key: "expected", label: { en: "Expected", ar: "المتوقع" } },
      { key: "actual", label: { en: "Actual", ar: "الفعلي" } },
    ],
  },
];

export const UI = {
  caption: {
    en: "A conceptual model of the Decision Twin structure. Not product data.",
    ar: "نموذج تصوّري لبنية توأم القرار، وليس بيانات من المنتج.",
  } satisfies Bi,
  staticView: { en: "Static view", ar: "العرض الثابت" } satisfies Bi,
  cinematicView: { en: "Cinematic view", ar: "العرض السينمائي" } satisfies Bi,
  skip: { en: "Skip the descent", ar: "تخطَّ الرحلة" } satisfies Bi,
  railLabel: { en: "Chapters of the descent", ar: "فصول الرحلة" } satisfies Bi,
  openWorkspace: { en: "Open Workspace", ar: "فتح مساحة العمل" } satisfies Bi,
  continue: { en: "Meet the agents", ar: "تعرّف على الوكلاء" } satisfies Bi,
  chapterWord: { en: "Chapter", ar: "الفصل" } satisfies Bi,
};
