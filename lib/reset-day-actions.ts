import { collection, doc, getDoc, increment, setDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  DEFAULT_DAYTIME_TIMES,
  EMPTY_PATH_MAP,
  type ResetDayPathMap,
  type ResetDayStatus,
} from "@/lib/reset-day";

function localDateKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function sessionsCollection(tenantId: string) {
  return collection(db, "tenants", tenantId, "resetDaySessions");
}

function sessionRef(tenantId: string, sessionId: string) {
  return doc(sessionsCollection(tenantId), sessionId);
}

export async function createResetDaySession(tenantId: string) {
  const now = Date.now();
  const sessionDate = localDateKey();
  const ref = doc(sessionsCollection(tenantId));
  await setDoc(ref, {
    id: ref.id,
    tenantId,
    title: "يوم إعادة ضبط المسار",
    sessionDate,
    status: "MORNING" satisfies ResetDayStatus,
    currentPhase: "morning",
    currentMorningQuestion: 0,
    answers: {},
    daytimeAnswers: {},
    daytimeSkipped: {},
    daytimeTimes: DEFAULT_DAYTIME_TIMES,
    currentDaytimePrompt: null,
    eveningAnswers: {},
    currentEveningQuestion: 0,
    daytime: { interruptions: {} },
    evening: { answers: {} },
    finalPathMap: null,
    createdAt: now,
    updatedAt: now,
    startedAt: now,
    morningCompletedAt: null,
    daytimeCompletedAt: null,
    eveningCompletedAt: null,
    completedAt: null,
    version: 1,
  });
  return ref.id;
}

export async function saveResetDayMorningProgress(params: { tenantId: string; sessionId: string; answers: Record<string, string>; currentMorningQuestion: number }) {
  await updateDoc(sessionRef(params.tenantId, params.sessionId), {
    answers: params.answers,
    currentMorningQuestion: params.currentMorningQuestion,
    updatedAt: Date.now(),
    version: increment(1),
  });
}

export async function completeResetDayMorning(params: { tenantId: string; sessionId: string; answers: Record<string, string>; currentMorningQuestion: number }) {
  const now = Date.now();
  await updateDoc(sessionRef(params.tenantId, params.sessionId), {
    answers: params.answers,
    currentMorningQuestion: params.currentMorningQuestion,
    status: "DAYTIME" satisfies ResetDayStatus,
    currentPhase: "daytime",
    morningCompletedAt: now,
    updatedAt: now,
    version: increment(1),
  });
}

export async function saveResetDayDaytimeProgress(params: {
  tenantId: string;
  sessionId: string;
  daytimeAnswers: Record<string, string>;
  daytimeSkipped: Record<string, boolean>;
  currentDaytimePrompt: string | null;
}) {
  await updateDoc(sessionRef(params.tenantId, params.sessionId), {
    daytimeAnswers: params.daytimeAnswers,
    daytimeSkipped: params.daytimeSkipped,
    currentDaytimePrompt: params.currentDaytimePrompt,
    updatedAt: Date.now(),
    version: increment(1),
  });
}

export async function completeResetDayDaytime(params: {
  tenantId: string;
  sessionId: string;
  daytimeAnswers: Record<string, string>;
  daytimeSkipped: Record<string, boolean>;
}) {
  const now = Date.now();
  await updateDoc(sessionRef(params.tenantId, params.sessionId), {
    daytimeAnswers: params.daytimeAnswers,
    daytimeSkipped: params.daytimeSkipped,
    status: "EVENING" satisfies ResetDayStatus,
    currentPhase: "evening",
    daytimeCompletedAt: now,
    updatedAt: now,
    version: increment(1),
  });
}

export async function saveResetDayEveningProgress(params: {
  tenantId: string;
  sessionId: string;
  eveningAnswers: Record<string, string>;
  currentEveningQuestion: number;
}) {
  await updateDoc(sessionRef(params.tenantId, params.sessionId), {
    eveningAnswers: params.eveningAnswers,
    currentEveningQuestion: params.currentEveningQuestion,
    updatedAt: Date.now(),
    version: increment(1),
  });
}

export async function completeResetDayEvening(params: {
  tenantId: string;
  sessionId: string;
  eveningAnswers: Record<string, string>;
  currentEveningQuestion: number;
}) {
  const now = Date.now();
  await updateDoc(sessionRef(params.tenantId, params.sessionId), {
    eveningAnswers: params.eveningAnswers,
    currentEveningQuestion: params.currentEveningQuestion,
    currentPhase: "final_path_map",
    eveningCompletedAt: now,
    updatedAt: now,
    version: increment(1),
  });
}

export async function saveResetDayPathMap(params: {
  tenantId: string;
  sessionId: string;
  finalPathMap: ResetDayPathMap;
}) {
  await updateDoc(sessionRef(params.tenantId, params.sessionId), {
    finalPathMap: params.finalPathMap,
    updatedAt: Date.now(),
    version: increment(1),
  });
}

export async function completeResetDaySession(params: {
  tenantId: string;
  sessionId: string;
  finalPathMap: ResetDayPathMap;
}) {
  const now = Date.now();
  await updateDoc(sessionRef(params.tenantId, params.sessionId), {
    finalPathMap: params.finalPathMap,
    status: "COMPLETED" satisfies ResetDayStatus,
    currentPhase: "final_path_map",
    completedAt: now,
    updatedAt: now,
    version: increment(1),
  });
}

export async function copyResetDayVisionToCompass(params: { tenantId: string; vision: string }) {
  const userRef = doc(db, "users", params.tenantId);
  const snapshot = await getDoc(userRef);
  const data = snapshot.exists() ? snapshot.data() : {};
  const currentCompass = data.compass && typeof data.compass === "object" ? data.compass : {};
  await setDoc(userRef, {
    compass: { ...currentCompass, vision: params.vision.trim() },
    updatedAt: Date.now(),
    version: increment(1),
  }, { merge: true });
}

export async function copyResetDayMonthProjectToFocus(params: {
  tenantId: string;
  monthProject: string;
  dailyLevers: string;
}) {
  await setDoc(doc(db, "users", params.tenantId), {
    focusCurrent: {
      title: params.monthProject.trim() || "مشروع الشهر",
      description: params.dailyLevers.trim(),
      priorities: [],
    },
    updatedAt: Date.now(),
    version: increment(1),
  }, { merge: true });
}

export { EMPTY_PATH_MAP };
