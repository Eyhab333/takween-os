export const RESET_DAY_STATUSES = ["MORNING", "DAYTIME", "EVENING", "COMPLETED"] as const;
export type ResetDayStatus = (typeof RESET_DAY_STATUSES)[number];
export type ResetDayPhase = "morning" | "daytime" | "evening" | "final_path_map";

export type ResetDayQuestion = {
  id: string;
  sectionId?: "reality" | "anti_vision" | "initial_vision";
  text: string;
};

export const MORNING_SECTIONS = {
  reality: "كشف الواقع",
  anti_vision: "الرؤية المضادة",
  initial_vision: "الرؤية الأولية",
} as const;

export const MORNING_QUESTIONS: ResetDayQuestion[] = [
  { id: "morning_reality_01", sectionId: "reality", text: "ما الشيء الذي يزعجك باستمرار، لكنك اعتدت وجوده حتى صار جزءًا طبيعيًا من حياتك؟" },
  { id: "morning_reality_02", sectionId: "reality", text: "ما أكثر ثلاثة أشياء اشتكيت منها خلال السنة الماضية، ومع ذلك لم تغيّرها فعليًا؟" },
  { id: "morning_reality_03", sectionId: "reality", text: "لو راقب شخص أفعالك بدل كلامك، فماذا سيعتقد أنك تريده فعلًا من حياتك؟" },
  { id: "morning_reality_04", sectionId: "reality", text: "ما الحقيقة عن حياتك الحالية التي يصعب عليك الاعتراف بها أمام شخص تحترمه؟" },
  { id: "morning_anti_vision_01", sectionId: "anti_vision", text: "تخيّل أن حياتك استمرت خمس سنوات كما هي تمامًا. كيف سيكون يوم عادي من أيامك؟" },
  { id: "morning_anti_vision_02", sectionId: "anti_vision", text: "مدّد الصورة إلى عشر سنوات: ما الذي ستكون قد خسرته أو فوّتَّه؟" },
  { id: "morning_anti_vision_03", sectionId: "anti_vision", text: "تخيّل أنك وصلت إلى نهاية حياتك دون أن تكسر هذا النمط. ما أكثر شيء ستندم أنك لم تعشه أو تجربه؟" },
  { id: "morning_anti_vision_04", sectionId: "anti_vision", text: "هل تعرف شخصًا يسير الآن في الطريق الذي قد تنتهي إليه أنت بعد سنوات؟ ماذا تشعر وأنت تتخيل نفسك مكانه؟" },
  { id: "morning_anti_vision_05", sectionId: "anti_vision", text: "ما الهوية أو الصورة التي تتمسك بها الآن، وقد تحتاج إلى التخلي عنها حتى تتغير؟" },
  { id: "morning_anti_vision_06", sectionId: "anti_vision", text: "لو نزعت كل الأعذار المقبولة، فما السبب الحقيقي الذي يعطلك عن التغيير؟" },
  { id: "morning_anti_vision_07", sectionId: "anti_vision", text: "إن كان سلوكك الحالي يحميك من شيء ما، فما الذي يحميك منه؟ وما الثمن الذي تدفعه مقابل هذه الحماية؟" },
  { id: "morning_initial_vision_01", sectionId: "initial_vision", text: "لو لم تكن مقيدًا بما هو واقعي الآن، كيف تريد أن تبدو حياتك بعد ثلاث سنوات؟ صف يومًا عاديًا فيها." },
  { id: "morning_initial_vision_02", sectionId: "initial_vision", text: "من يجب أن تصبح حتى تصبح هذه الحياة طبيعية بالنسبة لك؟ أكمل: «أنا شخص…»" },
  { id: "morning_initial_vision_03", sectionId: "initial_vision", text: "لو كنت بالفعل هذا الشخص، فما الشيء الواحد الذي كنت ستفعله هذا الأسبوع؟" },
];

export const DAYTIME_INTERRUPTION_QUESTIONS: ResetDayQuestion[] = [
  { id: "daytime_avoidance_01", text: "ما الذي أتجنبه الآن من خلال الشيء الذي أفعله؟" },
  { id: "daytime_observer_02", text: "لو شاهد شخص آخر الساعتين الماضيتين من يومي، فماذا سيعتقد أنني أريده فعلًا من حياتي؟" },
  { id: "daytime_direction_03", text: "هل ما أفعله الآن يقربني من الحياة التي أريدها، أم من الحياة التي أخشى أن أصل إليها؟" },
  { id: "daytime_important_04", text: "ما الشيء المهم الذي أتعامل معه وكأنه غير مهم؟" },
  { id: "daytime_identity_05", text: "ما الذي فعلته اليوم فقط لحماية صورتي عن نفسي أو رضا الآخرين، وليس لأنني أريده فعلًا؟" },
  { id: "daytime_alive_06", text: "متى شعرت اليوم أنك حي فعلًا؟ ومتى شعرت أنك فقط تؤدي اليوم بشكل آلي؟" },
];

export const DAYTIME_WALK_QUESTIONS: ResetDayQuestion[] = [
  { id: "daytime_walk_identity_01", text: "لو لم أعد بحاجة لأن يراني الناس بالصورة التي أحاول الحفاظ عليها، ماذا سيتغير؟" },
  { id: "daytime_walk_safety_02", text: "أين أختار الأمان في حياتي على حساب الحيوية والنمو؟" },
  { id: "daytime_walk_smallest_self_03", text: "ما أصغر تصرف يمكنني فعله غدًا يشبه الشخص الذي أريد أن أصبحه؟" },
];

export const DEFAULT_DAYTIME_TIMES: Record<string, string> = {
  daytime_avoidance_01: "11:00",
  daytime_observer_02: "13:30",
  daytime_direction_03: "15:15",
  daytime_important_04: "17:00",
  daytime_identity_05: "19:30",
  daytime_alive_06: "21:00",
};

export const EVENING_QUESTIONS: ResetDayQuestion[] = [
  { id: "evening_stuck_reason_01", text: "بعد كل ما رأيته اليوم، ما أكثر تفسير صادق لديك الآن لسبب بقائك عالقًا؟" },
  { id: "evening_real_enemy_02", text: "ما النمط أو المعتقد الداخلي الذي كان يقود قراراتك من الخلف؟ أعطه اسمًا واضحًا." },
  { id: "evening_antivision_summary_03", text: "اكتب جملة واحدة تصف الحياة التي ترفض أن تصل إليها." },
  { id: "evening_vision_summary_04", text: "اكتب جملة واحدة تصف الحياة التي تريد أن تبدأ في بنائها." },
  { id: "evening_year_lens_05", text: "بعد سنة من الآن، ما الشيء الملموس الذي لو تحقق ستعرف أنك كسرت النمط القديم فعلًا؟" },
  { id: "evening_month_lens_06", text: "بعد شهر من الآن، ما الذي يجب أن يكون قد حدث حتى يظل هدف السنة ممكنًا؟" },
  { id: "evening_daily_lens_07", text: "ما 2–3 أفعال تستطيع تخصيص وقت لها غدًا ويقوم بها الشخص الذي تريد أن تصبحه؟" },
];

export type ResetDayPathMap = {
  antiVision: string;
  vision: string;
  yearGoal: string;
  monthProject: string;
  dailyLevers: string;
  constraints: string;
};

export const EMPTY_PATH_MAP: ResetDayPathMap = {
  antiVision: "",
  vision: "",
  yearGoal: "",
  monthProject: "",
  dailyLevers: "",
  constraints: "",
};

export type ResetDaySession = {
  id: string;
  tenantId: string;
  title: string;
  sessionDate: string;
  status: ResetDayStatus;
  currentPhase: ResetDayPhase;
  currentMorningQuestion: number;
  answers: Record<string, string>;
  daytimeAnswers: Record<string, string>;
  daytimeSkipped: Record<string, boolean>;
  daytimeTimes: Record<string, string>;
  currentDaytimePrompt: string | null;
  eveningAnswers: Record<string, string>;
  currentEveningQuestion: number;
  finalPathMap: ResetDayPathMap | null;
  createdAt: number;
  updatedAt: number;
  startedAt: number;
  morningCompletedAt: number | null;
  daytimeCompletedAt: number | null;
  eveningCompletedAt: number | null;
  completedAt: number | null;
};

export function resetDayStatusLabel(status: ResetDayStatus) {
  if (status === "MORNING") return "الصباح";
  if (status === "DAYTIME") return "النهار";
  if (status === "EVENING") return "المساء";
  return "مكتمل";
}
