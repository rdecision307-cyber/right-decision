/**
 * The agent council, as the platform actually defines it.
 *
 * Source of truth: `backend/app/ai.py`
 *   - AGENT_SPECS            -> the four specialist roles below (ids and responsibilities)
 *   - AgentFinding           -> per-agent status ("completed" | "failed") and grounding score
 *   - MultiAgentAnalysisResponse.synthesis -> the executive synthesis
 *   - verify_ai_numeric_grounding          -> the numeric grounding check
 *
 * Every responsibility here restates a sentence of AGENT_SPECS; nothing is added.
 * No agent is shown as "running" anywhere on the landing page: this is a
 * description of the architecture, not a live feed.
 *
 * Arabic text is written natively, not machine-translated.
 */

import type { Bi } from "../descent/content";

export type AgentKind = "specialist" | "synthesis";

export interface CouncilAgent {
  id: "market" | "financial" | "location" | "risk" | "synthesis";
  kind: AgentKind;
  /** Identifier used by the backend (`agent_role`), or the response field for the synthesis. */
  backendId: string;
  name: Bi;
  /** What the agent is responsible for (from AGENT_SPECS). */
  role: Bi;
  /** The specific things it looks at, one per line. */
  focus: { en: string[]; ar: string[] };
  /** A hard rule the backend gives this agent, when there is one. */
  rule?: Bi;
}

export const COUNCIL: CouncilAgent[] = [
  {
    id: "market",
    kind: "specialist",
    backendId: "MarketAnalystAgent",
    name: { en: "Market Analyst", ar: "محلل السوق" },
    role: {
      en: "Analyzes the business sector and how well it fits the target audience, then raises the key questions the market still has to answer.",
      ar: "يحلّل قطاع النشاط ومدى ملاءمته للجمهور المستهدف، ويطرح الأسئلة الأساسية التي ما زال على السوق أن يجيب عنها.",
    },
    focus: {
      en: ["Business sector", "Target-audience fit", "Positioning", "Competitive dynamics", "Market verification questions"],
      ar: ["قطاع النشاط", "ملاءمة الجمهور المستهدف", "التموضع", "ديناميكيات المنافسة", "أسئلة التحقق من السوق"],
    },
  },
  {
    id: "financial",
    kind: "specialist",
    backendId: "FinancialExpertAgent",
    name: { en: "Financial Expert", ar: "الخبير المالي" },
    role: {
      en: "Evaluates the economics of the study: unit economics, break-even, payback, the budget gap and the worst, base and best scenarios.",
      ar: "يقيّم اقتصاديات الدراسة: اقتصاديات الوحدة ونقطة التعادل وفترة الاسترداد وفجوة الميزانية وسيناريوهات الأسوأ والأساسي والأفضل.",
    },
    focus: {
      en: ["Unit economics", "Break-even threshold", "Payback period", "Budget gap", "Worst / Base / Best scenarios"],
      ar: ["اقتصاديات الوحدة", "حدّ التعادل", "فترة الاسترداد", "فجوة الميزانية", "سيناريوهات الأسوأ / الأساسي / الأفضل"],
    },
    rule: {
      en: "Works only from the exact numbers in the deterministic feasibility study. It never invents or alters a financial figure.",
      ar: "يعمل فقط من الأرقام الدقيقة الواردة في دراسة الجدوى الحتمية، ولا يخترع أي رقم مالي ولا يعدّله.",
    },
  },
  {
    id: "location",
    kind: "specialist",
    backendId: "LocationSpecialistAgent",
    name: { en: "Location Specialist", ar: "أخصائي المواقع" },
    role: {
      en: "Evaluates the candidate locations and the trade-offs between foot traffic, accessibility and the balance of rent to revenue.",
      ar: "يقيّم المواقع المرشّحة والمفاضلة بين حركة المشاة وسهولة الوصول وتوازن الإيجار مع الإيراد.",
    },
    focus: {
      en: ["Candidate locations", "Foot traffic", "Accessibility", "Rent-to-revenue balance", "Site-selection criteria"],
      ar: ["المواقع المرشّحة", "حركة المشاة", "سهولة الوصول", "توازن الإيجار والإيراد", "معايير اختيار الموقع"],
    },
  },
  {
    id: "risk",
    kind: "specialist",
    backendId: "RiskRedTeamAgent",
    name: { en: "Risk Red Team", ar: "فريق المخاطر الأحمر" },
    role: {
      en: "Challenges optimistic revenue or volume assumptions, surfaces operational and financial blind spots, and proposes concrete mitigations.",
      ar: "يتحدّى افتراضات الإيراد أو الحجم المتفائلة، ويكشف النقاط العمياء التشغيلية والمالية، ويقترح خطط تخفيف محددة.",
    },
    focus: {
      en: ["Optimistic revenue assumptions", "Optimistic volume assumptions", "Operational blind spots", "Financial blind spots", "Concrete mitigations"],
      ar: ["افتراضات الإيراد المتفائلة", "افتراضات الحجم المتفائلة", "النقاط العمياء التشغيلية", "النقاط العمياء المالية", "خطط تخفيف محددة"],
    },
  },
  {
    id: "synthesis",
    kind: "synthesis",
    backendId: "ExecutiveAdvisorSynthesizer",
    name: { en: "Executive Synthesis", ar: "الخلاصة التنفيذية" },
    role: {
      en: "Brings the specialists’ findings together into one written recommendation.",
      ar: "يجمع نتائج المتخصصين في توصية مكتوبة واحدة.",
    },
    focus: {
      en: ["Findings from the four specialists", "One written recommendation"],
      ar: ["نتائج المتخصصين الأربعة", "توصية مكتوبة واحدة"],
    },
  },
];

/** The numeric grounding check, step by step (verify_ai_numeric_grounding). */
export const GROUNDING_STEPS: { title: Bi; body: Bi }[] = [
  {
    title: { en: "Read every number", ar: "قراءة كل رقم" },
    body: {
      en: "Each number in an agent’s summary, key points and facts is extracted.",
      ar: "يُستخرج كل رقم في ملخص الوكيل ونقاطه الأساسية وحقائقه.",
    },
  },
  {
    title: { en: "Match it to the inputs", ar: "مطابقته بالمدخلات" },
    body: {
      en: "It must match a number in the study’s deterministic inputs, within 1.5% for rounding. A few common values, such as 12 or 100, are always allowed.",
      ar: "يجب أن يطابق رقمًا في المدخلات الحتمية للدراسة، بهامش 1.5% للتقريب. وتُستثنى أرقام شائعة مثل 12 و100.",
    },
  },
  {
    title: { en: "Flag what doesn’t match", ar: "رصد ما لا يطابق" },
    body: {
      en: "Unmatched numbers are listed, and any fact that relies on one is moved to assumptions instead of being shown as verified.",
      ar: "تُسجَّل الأرقام غير المطابقة، وأي حقيقة تعتمد على رقم منها تُنقل إلى الافتراضات بدل عرضها كحقيقة موثقة.",
    },
  },
  {
    title: { en: "Score it", ar: "تقييمه" },
    body: {
      en: "Every agent gets a numeric grounding score, and the run gets an overall grounding report.",
      ar: "يحصل كل وكيل على درجة توثيق رقمي، وتحصل الجولة كلها على تقرير توثيق عام.",
    },
  },
];

/** The states a run can honestly report (AgentFinding.status, MultiAgentAnalysisResponse.status). */
export const RUN_STATES: Bi[] = [
  { en: "Completed", ar: "مكتمل" },
  { en: "Partial failure", ar: "فشل جزئي" },
  { en: "Failed", ar: "فشل" },
  { en: "Not configured", ar: "غير مُهيَّأ" },
];
