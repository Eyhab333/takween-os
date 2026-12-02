import {
  collection,
  doc,
  increment,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type {
  AspectExploration,
  Dream,
  FutureDayScenario,
  GapAnalysis,
  IdentityStatement,
} from "@/lib/vision-making";

const journeys = (tenantId: string) =>
  collection(db, "tenants", tenantId, "visionMakingJourneys");
const journeyRef = (tenantId: string, journeyId: string) =>
  doc(journeys(tenantId), journeyId);
const childRef = (
  tenantId: string,
  journeyId: string,
  name: string,
  id: string,
) => doc(db, "tenants", tenantId, "visionMakingJourneys", journeyId, name, id);
const touch = () => ({ updatedAt: Date.now(), version: increment(1) });

export async function createVisionMakingJourney(
  tenantId: string,
  title?: string,
) {
  const ref = doc(journeys(tenantId));
  const now = Date.now();
  await setDoc(ref, {
    id: ref.id,
    tenantId,
    title: title?.trim() || "رحلة صناعة رؤية",
    status: "DRAFT",
    schemaVersion: 1,
    sourceReferences: { assessmentUpdatedAt: null, resetDaySessionId: null },
    futureSupport: {
      majorChoices: null,
      visionComposition: null,
      adoptedVisionReference: null,
    },
    createdAt: now,
    updatedAt: now,
    version: 1,
  });
  return ref.id;
}

export async function updateVisionJourneyTitle(
  tenantId: string,
  journeyId: string,
  title: string,
) {
  await updateDoc(journeyRef(tenantId, journeyId), {
    title: title.trim() || "رحلة صناعة رؤية",
    ...touch(),
  });
}

export async function saveFutureDayScenario(
  tenantId: string,
  journeyId: string,
  scenario: Omit<FutureDayScenario, "createdAt" | "updatedAt"> & {
    createdAt?: number;
  },
) {
  const now = Date.now();
  await setDoc(
    childRef(tenantId, journeyId, "futureDayScenarios", scenario.id),
    {
      ...scenario,
      createdAt: scenario.createdAt ?? now,
      updatedAt: now,
      archived: false,
    },
    { merge: true },
  );
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
export async function archiveFutureDayScenario(
  tenantId: string,
  journeyId: string,
  id: string,
) {
  await updateDoc(childRef(tenantId, journeyId, "futureDayScenarios", id), {
    archived: true,
    ...touch(),
  });
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
export async function saveAspectExploration(
  tenantId: string,
  journeyId: string,
  exploration: AspectExploration,
) {
  await setDoc(
    childRef(tenantId, journeyId, "aspectExplorations", exploration.aspectId),
    { ...exploration, id: exploration.aspectId, updatedAt: Date.now() },
    { merge: true },
  );
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
export async function saveIdentityReflections(
  tenantId: string,
  journeyId: string,
  answers: Record<string, string>,
) {
  await setDoc(
    childRef(tenantId, journeyId, "identity", "reflections"),
    { id: "reflections", answers, updatedAt: Date.now() },
    { merge: true },
  );
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
export async function saveGapAnalysis(
  tenantId: string,
  journeyId: string,
  analysis: GapAnalysis,
) {
  await setDoc(
    childRef(tenantId, journeyId, "gapAnalysis", analysis.aspectId),
    { ...analysis, id: analysis.aspectId, updatedAt: Date.now() },
    { merge: true },
  );
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
export async function saveIdentityStatement(
  tenantId: string,
  journeyId: string,
  item: IdentityStatement,
) {
  await setDoc(
    childRef(tenantId, journeyId, "identityStatements", item.id),
    { ...item, updatedAt: Date.now() },
    { merge: true },
  );
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
export async function saveDream(
  tenantId: string,
  journeyId: string,
  item: Dream,
) {
  await setDoc(
    childRef(tenantId, journeyId, "dreams", item.id),
    { ...item, updatedAt: Date.now() },
    { merge: true },
  );
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
export async function archiveVisionItem(
  tenantId: string,
  journeyId: string,
  collectionName: "identityStatements" | "dreams",
  id: string,
) {
  await updateDoc(childRef(tenantId, journeyId, collectionName, id), {
    archived: true,
    ...touch(),
  });
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
export async function swapVisionOrder(
  tenantId: string,
  journeyId: string,
  collectionName: "identityStatements" | "dreams",
  first: { id: string; orderKey: number },
  second: { id: string; orderKey: number },
) {
  const batch = writeBatch(db);
  batch.update(childRef(tenantId, journeyId, collectionName, first.id), {
    orderKey: second.orderKey,
    ...touch(),
  });
  batch.update(childRef(tenantId, journeyId, collectionName, second.id), {
    orderKey: first.orderKey,
    ...touch(),
  });
  batch.update(journeyRef(tenantId, journeyId), touch());
  await batch.commit();
}

export async function saveVisionChoiceItem<T extends { id: string }>(
  tenantId: string,
  journeyId: string,
  collectionName:
    | "values"
    | "lifeSeasons"
    | "aspectPriorities"
    | "dreamEvaluations"
    | "boundaries"
    | "notNowItems",
  item: T,
) {
  const now = Date.now();
  await setDoc(
    childRef(tenantId, journeyId, collectionName, item.id),
    { ...item, updatedAt: now, version: increment(1) },
    { merge: true },
  );
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
export async function archiveVisionChoiceItem(
  tenantId: string,
  journeyId: string,
  collectionName: "values" | "lifeSeasons" | "boundaries" | "notNowItems",
  id: string,
) {
  await updateDoc(childRef(tenantId, journeyId, collectionName, id), {
    archived: true,
    status: collectionName === "lifeSeasons" ? "ARCHIVED" : "ARCHIVED",
    ...touch(),
  });
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
export async function swapVisionChoiceOrder(
  tenantId: string,
  journeyId: string,
  collectionName:
    | "values"
    | "lifeSeasons"
    | "aspectPriorities"
    | "boundaries"
    | "notNowItems",
  first: { id: string; orderKey: number },
  second: { id: string; orderKey: number },
) {
  const batch = writeBatch(db);
  batch.update(childRef(tenantId, journeyId, collectionName, first.id), {
    orderKey: second.orderKey,
    ...touch(),
  });
  batch.update(childRef(tenantId, journeyId, collectionName, second.id), {
    orderKey: first.orderKey,
    ...touch(),
  });
  batch.update(journeyRef(tenantId, journeyId), touch());
  await batch.commit();
}

export async function activateLifeSeason(
  tenantId: string,
  journeyId: string,
  seasonId: string,
) {
  const { runTransaction, query, where, getDocsFromServer } =
    await import("firebase/firestore");
  const seasons = collection(
    db,
    "tenants",
    tenantId,
    "visionMakingJourneys",
    journeyId,
    "lifeSeasons",
  );
  await runTransaction(db, async (transaction) => {
    const current = await getDocsFromServer(
      query(seasons, where("status", "==", "ACTIVE")),
    );
    await transaction.get(journeyRef(tenantId, journeyId));
    current.docs.forEach((item) => {
      if (item.id !== seasonId)
        transaction.update(item.ref, {
          status: "DRAFT",
          updatedAt: Date.now(),
          version: increment(1),
        });
    });
    transaction.update(childRef(tenantId, journeyId, "lifeSeasons", seasonId), {
      status: "ACTIVE",
      archived: false,
      updatedAt: Date.now(),
      version: increment(1),
    });
    transaction.update(journeyRef(tenantId, journeyId), touch());
  });
}

export async function saveChoicesSummary(
  tenantId: string,
  journeyId: string,
  summary: { reflection: string; reminder: string; notes: string },
) {
  await setDoc(
    childRef(tenantId, journeyId, "choicesSummary", "summary"),
    { id: "summary", ...summary, updatedAt: Date.now(), version: increment(1) },
    { merge: true },
  );
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
export async function addDreamToNotNow(
  tenantId: string,
  journeyId: string,
  params: { dreamId: string; title: string; seasonId: string | null },
) {
  const id = `dream__${params.seasonId ?? "draft"}__${params.dreamId}`;
  const ref = childRef(tenantId, journeyId, "notNowItems", id);
  const now = Date.now();
  await setDoc(
    ref,
    {
      id,
      dreamId: params.dreamId,
      title: params.title,
      description: "",
      reason: "",
      reconsiderWhen: "",
      reviewDate: "",
      seasonId: params.seasonId,
      aspectId: null,
      status: "ACTIVE",
      orderKey: now,
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    { merge: true },
  );
  await updateDoc(journeyRef(tenantId, journeyId), touch());
  return id;
}
export async function deleteVisionChoiceItem(
  tenantId: string,
  journeyId: string,
  collectionName: "aspectPriorities" | "dreamEvaluations",
  id: string,
) {
  const { deleteDoc } = await import("firebase/firestore");
  await deleteDoc(childRef(tenantId, journeyId, collectionName, id));
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
export async function setDreamEvaluationDecision(
  tenantId: string,
  journeyId: string,
  dreamId: string,
  seasonId: string | null,
  decision: "NOW" | "NOT_NOW" | "UNDECIDED",
) {
  const id = `${seasonId ?? "draft"}__${dreamId}`;
  await setDoc(
    childRef(tenantId, journeyId, "dreamEvaluations", id),
    { id, dreamId, seasonId, decision, updatedAt: Date.now() },
    { merge: true },
  );
  await updateDoc(journeyRef(tenantId, journeyId), touch());
}
