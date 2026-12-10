export type WorkspaceGroupId = "reality" | "exploration" | "choices" | "composition";
export type StationStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "SKIPPED";

export const WORKSPACE_GROUPS: { id: WorkspaceGroupId; title: string }[] = [
  { id: "reality", title: "فهم الواقع" },
  { id: "exploration", title: "استكشاف المستقبل" },
  { id: "choices", title: "الاختيارات الكبرى" },
  { id: "composition", title: "صياغة الرؤية واعتمادها" },
];

export const WORKSPACE_STATIONS = [
  { id: "assessment", group: "reality", title: "تقييم جوانب الحياة", available: true },
  { id: "time-audit", group: "reality", title: "أين يذهب وقتي", available: true },
  { id: "reset-day", group: "reality", title: "يوم إعادة ضبط المسار", available: true },
  { id: "future-day", group: "exploration", title: "يوم من حياتي المستقبلية", available: true },
  { id: "aspect-visions", group: "exploration", title: "رؤيتي في كل جانب", available: true },
  { id: "identity", group: "exploration", title: "الإنسان الذي أريد أن أكونه", available: true },
  { id: "dream-bank", group: "exploration", title: "بنك الأحلام", available: true },
  { id: "gap-analysis", group: "exploration", title: "اكتشاف الفجوة", available: true },
  { id: "values", group: "choices", title: "اكتشاف القيم الحاكمة", available: true },
  { id: "seasons", group: "choices", title: "مواسم الحياة", available: true },
  { id: "priorities", group: "choices", title: "ترتيب أولويات جوانب الحياة", available: true },
  { id: "choice-cost", group: "choices", title: "ثمن الاختيارات", available: true },
  { id: "boundaries", group: "choices", title: "غير قابل للتفاوض", available: true },
  { id: "not-now", group: "choices", title: "قائمة ليس الآن", available: true },
  { id: "choices-summary", group: "choices", title: "وثيقة الاختيارات الكبرى", available: true },
  { id: "journey-outputs", group: "composition", title: "مخرجات رحلتي", available: false },
  { id: "vision-document", group: "composition", title: "وثيقة رؤيتي", available: false },
  { id: "vision-review", group: "composition", title: "اختبار الرؤية", available: false },
  { id: "vision-adoption", group: "composition", title: "اعتماد الرؤية", available: false },
] as const;

export type StationId = (typeof WORKSPACE_STATIONS)[number]["id"];
export type StationProgress = Partial<Record<StationId, { status: StationStatus; startedAt?: number; completedAt?: number; updatedAt: number }>>;

export function availableWorkspaceStations() {
  return WORKSPACE_STATIONS.filter((station) => station.available);
}

export function workspaceProgress(progress: StationProgress) {
  const stations = availableWorkspaceStations();
  const count = (status: StationStatus) => stations.filter((station) => progress[station.id]?.status === status).length;
  const completed = count("COMPLETED");
  return { total: stations.length, completed, inProgress: count("IN_PROGRESS"), skipped: count("SKIPPED"), percentage: stations.length ? Math.round((completed / stations.length) * 100) : 0 };
}
