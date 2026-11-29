import { collection, doc, increment, setDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export type AchievementDateKind = "full" | "year" | "none";

export type AchievementInput = {
  title: string;
  aspectId: string;
  dateKind: AchievementDateKind;
  dateKey: string;
  year: string;
  description: string;
  effort: string;
  impact: string;
  proud: boolean;
};

function achievementsCollection(tenantId: string) {
  return collection(db, "tenants", tenantId, "achievements");
}

function normalizedDate(input: AchievementInput) {
  if (input.dateKind === "full") {
    return { dateKind: "full" as const, dateKey: input.dateKey || null, year: null };
  }
  if (input.dateKind === "year") {
    return { dateKind: "year" as const, dateKey: null, year: input.year.trim() || null };
  }
  return { dateKind: "none" as const, dateKey: null, year: null };
}

export async function saveAchievement(params: {
  tenantId: string;
  achievementId?: string;
  input: AchievementInput;
}) {
  const now = Date.now();
  const reference = params.achievementId
    ? doc(achievementsCollection(params.tenantId), params.achievementId)
    : doc(achievementsCollection(params.tenantId));
  const dates = normalizedDate(params.input);
  const values = {
    tenantId: params.tenantId,
    title: params.input.title.trim(),
    aspectId: params.input.aspectId,
    ...dates,
    description: params.input.description.trim(),
    effort: params.input.effort.trim(),
    impact: params.input.impact.trim(),
    proud: params.input.proud,
    archived: false,
    updatedAt: now,
  };

  if (params.achievementId) {
    await updateDoc(reference, { ...values, version: increment(1) });
  } else {
    await setDoc(reference, {
      id: reference.id,
      ...values,
      createdAt: now,
      version: 1,
    });
  }

  return reference.id;
}

export async function archiveAchievement(params: { tenantId: string; achievementId: string }) {
  const now = Date.now();
  await updateDoc(doc(achievementsCollection(params.tenantId), params.achievementId), {
    archived: true,
    archivedAt: now,
    updatedAt: now,
    version: increment(1),
  });
}
