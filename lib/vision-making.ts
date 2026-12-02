export type VisionJourneyStatus = "DRAFT" | "ADOPTED" | "ARCHIVED";

export type VisionMakingJourney = {
  id: string;
  tenantId: string;
  title: string;
  status: VisionJourneyStatus;
  schemaVersion: number;
  createdAt: number;
  updatedAt: number;
  version: number;
  sourceReferences: { assessmentUpdatedAt: number | null; resetDaySessionId: string | null };
  futureSupport: { majorChoices: null; visionComposition: null; adoptedVisionReference: null };
};

export type FutureDayScenario = {
  id: string;
  title: string;
  horizon: "3" | "5" | "10" | "other";
  customHorizon: string;
  scenarioType: "work" | "day_off" | "custom";
  answers: Record<string, string>;
  createdAt: number;
  updatedAt: number;
  orderKey: number;
  archived: boolean;
};

export type AspectExploration = {
  id: string;
  aspectId: string;
  answers: Record<string, string>;
  summary: string;
  updatedAt: number;
};

export type IdentityStatement = { id: string; text: string; orderKey: number; archived: boolean; createdAt: number; updatedAt: number };
export type Dream = { id: string; title: string; description: string; aspectId: string | null; whyItMatters: string; orderKey: number; archived: boolean; createdAt: number; updatedAt: number };
export type GapAnalysis = { id: string; aspectId: string; answers: Record<string, string>; updatedAt: number };

export type Prompt = { id: string; text: string };

export const FUTURE_DAY_PROMPTS: Prompt[] = [
  { id: "future_day_place_01", text: "أين أعيش؟ وكيف تبدو البيئة المحيطة بي؟" },
  { id: "future_day_start_02", text: "كيف أبدأ يومي؟" },
  { id: "future_day_worship_03", text: "كيف تبدو علاقتي بالله وعبادتي؟" },
  { id: "future_day_work_04", text: "كيف أقضي ساعات عملي؟ وما طبيعة العمل الذي أمارسه؟" },
  { id: "future_day_health_05", text: "كيف تبدو صحتي وطاقتي الجسدية؟" },
  { id: "future_day_family_06", text: "كيف أقضي وقتي مع أسرتي؟" },
  { id: "future_day_learning_07", text: "ماذا أتعلم؟ وما اهتماماتي؟" },
  { id: "future_day_leisure_08", text: "كيف أقضي وقت فراغي؟" },
  { id: "future_day_sleep_09", text: "بماذا أشعر عندما أضع رأسي على الوسادة في نهاية اليوم؟" },
];

export const IDENTITY_PROMPTS: Prompt[] = [
  { id: "identity_traits_01", text: "ما الصفات التي أريد أن تكون جزءًا من شخصيتي؟" },
  { id: "identity_difficulties_02", text: "كيف أريد أن أتصرف عند مواجهة الصعوبات؟" },
  { id: "identity_habits_03", text: "ما السلوكيات التي أريد أن تصبح طبيعية وتلقائية بالنسبة لي؟" },
  { id: "identity_release_04", text: "ما الصفات والأنماط التي أريد التخلص منها؟" },
  { id: "identity_relating_05", text: "كيف أريد أن أتعامل مع نفسي ومع الآخرين؟" },
  { id: "identity_principles_06", text: "ما المبادئ التي أريد أن تظهر في تصرفاتي اليومية؟" },
];

export const GAP_PROMPTS: Prompt[] = [
  { id: "gap_current_future_01", text: "ما الفجوة بين واقعي الحالي والحياة التي أريدها؟" },
  { id: "gap_internal_02", text: "ما العوائق الداخلية التي تمنعني من عبور هذه الفجوة؟" },
  { id: "gap_external_03", text: "ما الظروف أو العوائق الخارجية التي تؤثر عليّ؟" },
  { id: "gap_resources_04", text: "ما القدرات أو الموارد التي أحتاج إلى اكتسابها؟" },
  { id: "gap_change_05", text: "ما الذي يحتاج إلى تغيير حتى أقترب من مستقبلي المرغوب؟" },
];

const aspectPrompts: Record<string, string[]> = {
  ib_card_inner_allah: ["كيف أريد أن تكون علاقتي بالله؟", "كيف أريد أن تكون عبادتي واستقامتي؟", "ما المستوى العلمي الشرعي الذي أطمح إليه؟", "كيف أريد أن يظهر أثر العلم والعمل الصالح في حياتي؟", "كيف أعرف أنني أتقدم في هذا الجانب؟"],
  asp_card_professional: ["ما طبيعة العمل الذي أريد ممارسته؟", "ما المهارات التي أريد إتقانها؟", "ما القيمة التي أريد تقديمها من خلال عملي؟", "كيف تبدو بيئة العمل المناسبة لي؟", "كيف أريد أن يكون توازن عملي مع بقية حياتي؟"],
  asp_card_financial: ["ماذا يعني الاستقرار المالي بالنسبة لي؟", "ما مصادر الدخل التي أطمح إلى بنائها؟", "كيف أريد أن أدير أموالي؟", "ماذا يعني الاستقلال المالي بالنسبة لي؟", "ما الحدود التي لن أتجاوزها لتحقيق أهدافي المالية؟"],
  asp_card_health: ["كيف أريد أن تكون صحتي بعد سنوات؟", "ما القدرات التي أريد أن يمتلكها جسدي؟", "ما نمط الحياة الصحي الذي أريد أن يصبح طبيعيًا بالنسبة لي؟", "ما المشكلات التي أريد تجاوزها؟", "كيف أعرف أنني وصلت إلى وضع صحي مرضٍ؟"],
  asp_card_psych: ["كيف أريد أن تكون حالتي النفسية؟", "كيف أريد التعامل مع الضغوط والصعوبات؟", "ما الأنماط النفسية التي أريد تجاوزها؟", "ما الذي يمنحني السكينة والاستقرار؟", "كيف أريد التعامل مع مشاعري؟"],
  asp_card_mental: ["ما المعارف التي أريد اكتسابها؟", "ما المهارات العقلية التي أريد تطويرها؟", "كيف أريد أن يكون أسلوبي في التعلم والتفكير؟", "ما المجالات التي أريد التعمق فيها؟", "كيف أريد أن يستمر نموي المعرفي؟"],
  asp_card_personal: ["كيف أريد أن يكون نمط حياتي؟", "ما الاهتمامات التي أريد تنميتها؟", "ما التجارب التي أريد خوضها؟", "ما الأشياء التي أريد الاستمتاع بها؟", "ما الصفات الشخصية التي أريد تطويرها؟"],
  asp_card_family: ["كيف أريد أن تكون علاقتي بأسرتي؟", "كيف أريد أن أقضي وقتي معهم؟", "ما نوع البيئة الأسرية التي أريد بناءها؟", "كيف أريد أداء مسؤولياتي الأسرية؟", "ما الأثر الذي أريد تركه في أسرتي؟"],
  asp_card_relatives: ["كيف أريد أن تكون علاقتي بأقاربي؟", "كيف أريد المحافظة على صلة الرحم؟", "ما المسؤوليات العائلية التي أريد القيام بها؟", "كيف أريد التعامل مع الخلافات العائلية؟", "ما الحدود الصحية التي أحتاج إليها؟"],
  asp_card_social: ["ما نوع العلاقات والصداقات التي أريدها؟", "كيف أريد أن أختار صحبتي؟", "كيف أريد أن أتفاعل مع المجتمع؟", "ما العلاقات التي أريد تحسينها؟", "ما الأثر الاجتماعي الذي أريد تحقيقه؟"],
  asp_card_human: ["كيف أريد أن أنفع الآخرين؟", "ما المشكلات التي أريد المساهمة في حلها؟", "ما المعرفة أو الخبرة التي أريد مشاركتها؟", "ما الأثر الذي أريد تركه في حياة الناس؟", "كيف أريد أن يكون عطائي مستدامًا؟"],
};

export function aspectPromptsFor(aspectId: string): Prompt[] {
  const prompts = aspectPrompts[aspectId] ?? ["كيف أريد أن يبدو هذا الجانب من حياتي؟", "ما التغيير الذي أريد رؤيته هنا؟", "ما الذي يهمني حقًا في هذا الجانب؟", "كيف أعرف أنني أتقدم فيه؟"];
  return prompts.map((text, index) => ({ id: `aspect_${aspectId}_${String(index + 1).padStart(2, "0")}`, text }));
}

export function journeyFromSnapshot(id: string, data: Record<string, unknown>): VisionMakingJourney | null {
  if (typeof data.tenantId !== "string") return null;
  return {
    id,
    tenantId: data.tenantId,
    title: typeof data.title === "string" && data.title.trim() ? data.title : "رحلة صناعة رؤية",
    status: data.status === "ADOPTED" || data.status === "ARCHIVED" ? data.status : "DRAFT",
    schemaVersion: typeof data.schemaVersion === "number" ? data.schemaVersion : 1,
    createdAt: typeof data.createdAt === "number" ? data.createdAt : 0,
    updatedAt: typeof data.updatedAt === "number" ? data.updatedAt : 0,
    version: typeof data.version === "number" ? data.version : 1,
    sourceReferences: {
      assessmentUpdatedAt: typeof (data.sourceReferences as Record<string, unknown> | undefined)?.assessmentUpdatedAt === "number" ? (data.sourceReferences as Record<string, number>).assessmentUpdatedAt : null,
      resetDaySessionId: typeof (data.sourceReferences as Record<string, unknown> | undefined)?.resetDaySessionId === "string" ? (data.sourceReferences as Record<string, string>).resetDaySessionId : null,
    },
    futureSupport: { majorChoices: null, visionComposition: null, adoptedVisionReference: null },
  };
}

export function dateLabel(timestamp: number) {
  if (!timestamp) return "";
  return new Intl.DateTimeFormat("ar-EG-u-nu-latn", { dateStyle: "medium" }).format(new Date(timestamp));
}

export type LifeSeasonStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";
export type LifeSeason = { id: string; title: string; description: string; startDate: string; endDate: string; reviewDate: string; reason: string; outcomes: string; successCriteria: string; status: LifeSeasonStatus; orderKey: number; archived: boolean; createdAt: number; updatedAt: number };
export type VisionValue = { id: string; title: string; meaning: string; dailyAppearance: string; orderKey: number; archived: boolean; createdAt: number; updatedAt: number };
export type AspectPriorityCategory = "GROWTH" | "MAINTAIN" | "GRADUAL" | "PARTIALLY_DEFERRED";
export type AspectPriority = { id: string; aspectId: string; seasonId: string | null; category: AspectPriorityCategory; explanation: string; maintenanceLevel: string; development: string; orderKey: number; updatedAt: number };
export type DreamDecision = "NOW" | "NOT_NOW" | "UNDECIDED";
export type DreamEvaluation = { id: string; dreamId: string; seasonId: string | null; decision: DreamDecision; answers: Record<string, string>; createdAt: number; updatedAt: number };
export type VisionBoundary = { id: string; title: string; explanation: string; practicalRule: string; valueId: string | null; aspectId: string | null; seasonId: string | null; orderKey: number; archived: boolean; createdAt: number; updatedAt: number };
export type NotNowItem = { id: string; dreamId: string | null; title: string; description: string; reason: string; reconsiderWhen: string; reviewDate: string; seasonId: string | null; aspectId: string | null; status: "ACTIVE" | "RECONSIDERING" | "ARCHIVED"; orderKey: number; archived: boolean; createdAt: number; updatedAt: number };
export type ChoicesSummary = { id: "summary"; reflection: string; reminder: string; notes: string; updatedAt: number };

export const SUGGESTED_VALUES = ["رضا الله", "العلم", "الاستقلال", "الأسرة", "الصحة", "الحرية", "الإتقان", "الصدق", "السكينة", "الاستقرار", "الشجاعة", "الانضباط", "الإبداع", "نفع الآخرين", "البساطة", "المسؤولية", "الوفاء", "النمو", "العدل", "الصبر", "الأمانة", "الرحمة"];
export const SUGGESTED_SEASONS = ["موسم البناء والتأسيس", "موسم طلب العلم", "موسم التعافي الصحي", "موسم بناء المهارات", "موسم الاستقرار الأسري", "موسم تأسيس مشروع", "موسم ترتيب الأوضاع المالية", "موسم التوسع والنمو", "موسم إعادة ترتيب الحياة"];
export const VALUE_REFLECTIONS: Prompt[] = [
  { id: "values_guidance_01", text: "ما القيم التي أريد أن تحكم قراراتي؟" },
  { id: "values_behavior_02", text: "ما القيم التي أقول إنها مهمة، لكن سلوكي لا يعكسها؟" },
  { id: "values_nonnegotiable_03", text: "ما القيم التي لن أتخلى عنها حتى في الظروف الصعبة؟" },
  { id: "values_daily_04", text: "كيف أريد أن تظهر أهم قيمي في حياتي اليومية؟" },
];
export const DREAM_EVALUATION_PROMPTS: Prompt[] = [
  { id: "gain", text: "ماذا سأكسب إذا اخترت هذا الطريق؟" }, { id: "worth", text: "لماذا يستحق هذا الحلم اهتمامي؟" }, { id: "effort", text: "ما الوقت والجهد الذي سأحتاج إلى بذله؟" }, { id: "resources", text: "ما التكلفة المالية أو الموارد المطلوبة؟" }, { id: "defer", text: "ما الفرص أو الأنشطة التي قد أحتاج إلى تأجيلها؟" }, { id: "protect", text: "ما الذي لن أضحي به لتحقيق هذا الحلم؟" }, { id: "path", text: "هل أريد الطريق نفسه، أم أريد النتيجة فقط؟" }, { id: "season", text: "هل يناسب هذا الحلم موسمي الحالي؟" },
];
export const PRIORITY_LABELS: Record<AspectPriorityCategory, { title: string; description: string }> = {
  GROWTH: { title: "جوانب النمو", description: "أستثمر فيها وقتًا وجهدًا إضافيًا لتحقيق نقلة واضحة." },
  MAINTAIN: { title: "جوانب المحافظة", description: "أحافظ على مستواها وأؤدي مسؤولياتي فيها." },
  GRADUAL: { title: "جوانب النمو التدريجي", description: "أطورها بهدوء دون أن تصبح محور الموسم." },
  PARTIALLY_DEFERRED: { title: "جوانب مؤجلة جزئيًا", description: "أؤجل بعض مشروعات التوسع فيها دون إهمال الحقوق والمسؤوليات." },
};
export const DECISION_LABELS: Record<DreamDecision, string> = { NOW: "أختاره الآن", NOT_NOW: "ليس الآن", UNDECIDED: "لم أقرر بعد" };
