export type ElasticReportGroup = {
  id: string;
  parentId: string;
  title: string;
  orderKey: string;
  createdAt: number | null;
  archived: boolean;
};
export type ElasticReportMajor = {
  id: string;
  title: string;
  orderKey: string;
  archived: boolean;
};
export type ElasticReportSubHabit = {
  id: string;
  parentId: string;
  title: string;
  levels: string[];
  orderKey: string;
  archived: boolean;
};
export type ElasticReportRecord = {
  id: string;
  dateKey: string;
  majorGroupId: string | null;
  habitGroupId: string;
  subHabitId: string;
  level: number;
  createdAt: number;
  updatedAt: number;
  archived: boolean;
};
export type Period = { start: string; end: string; days: string[] };

export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function dateFromKey(key: string) {
  return new Date(`${key}T12:00:00`);
}
export function addDays(key: string, amount: number) {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + amount);
  return localDateKey(date);
}
export function periodForDays(days: number, end = localDateKey()): Period {
  const start = addDays(end, -(days - 1));
  return {
    start,
    end,
    days: Array.from({ length: days }, (_, index) => addDays(start, index)),
  };
}
export function periodFromRange(start: string, end: string): Period {
  const days: string[] = [];
  for (let key = start; key <= end; key = addDays(key, 1)) days.push(key);
  return { start, end, days };
}
export function dateKeyFromTimestamp(timestamp: number) {
  return localDateKey(new Date(timestamp));
}
export function arabicRange(period: Period) {
  const format = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `${format.format(dateFromKey(period.start))} — ${format.format(dateFromKey(period.end))}`;
}
export function finalRecords(records: ElasticReportRecord[]) {
  const map = new Map<string, ElasticReportRecord>();
  records
    .filter(
      (record) => !record.archived && record.level >= 1 && record.level <= 7,
    )
    .forEach((record) => {
      const key = `${record.dateKey}__${record.habitGroupId}`;
      const old = map.get(key);
      if (!old || record.updatedAt >= old.updatedAt) map.set(key, record);
    });
  return [...map.values()];
}
export function groupStats(
  group: ElasticReportGroup,
  period: Period,
  records: ElasticReportRecord[],
) {
  if (group.createdAt === null)
    return {
      eligibleDays: null as number | null,
      completedDays: records.length,
      consistency: null as number | null,
      averageLevel: records.length
        ? records.reduce((sum, record) => sum + record.level, 0) /
          records.length
        : null,
      maxLevel: records.length
        ? Math.max(...records.map((record) => record.level))
        : null,
    };
  const createdDateKey = dateKeyFromTimestamp(group.createdAt);
  const eligible = period.days.filter((day) => day >= createdDateKey);
  const completed = records.filter((record) =>
    eligible.includes(record.dateKey),
  );
  return {
    eligibleDays: eligible.length,
    completedDays: completed.length,
    consistency: eligible.length
      ? (completed.length / eligible.length) * 100
      : null,
    averageLevel: completed.length
      ? completed.reduce((sum, record) => sum + record.level, 0) /
        completed.length
      : null,
    maxLevel: completed.length
      ? Math.max(...completed.map((record) => record.level))
      : null,
  };
}
export function levelDistribution(records: ElasticReportRecord[]) {
  return Array.from(
    { length: 7 },
    (_, index) => records.filter((record) => record.level === index + 1).length,
  );
}
