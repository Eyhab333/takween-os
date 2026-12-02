import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";

export type VisionMakingSources = {
  assessment: { updatedAt: number | null; scoredCount: number; totalCount: number };
  timeAudit: { recordedDays: number; monthKey: string };
  resetDay: { completedAt: number | null; title: string | null };
};

const monthKey = () => `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;

export async function loadVisionMakingSources(tenantId: string): Promise<VisionMakingSources> {
  const [user, timeEntries, resetSessions] = await Promise.all([
    getDoc(doc(db, "users", tenantId)),
    getDocs(query(collection(db, "tenants", tenantId, "timeAuditEntries"), where("monthKey", "==", monthKey()))),
    getDocs(query(collection(db, "tenants", tenantId, "resetDaySessions"), orderBy("updatedAt", "desc"), limit(50))),
  ]);

  const review = user.exists() ? (user.data().aspectsCurrentReview as Record<string, unknown> | undefined) : undefined;
  const items = review && typeof review.items === "object" && review.items ? Object.values(review.items as Record<string, Record<string, unknown>>) : [];
  const scoredCount = items.filter((item) => typeof item.score === "number").length;
  const recordedDays = new Set(timeEntries.docs.map((entry) => entry.data()).filter((entry) => entry.archived !== true && typeof entry.dateKey === "string").map((entry) => entry.dateKey)).size;
  const completed = resetSessions.docs.map((entry) => entry.data()).find((entry) => entry.status === "COMPLETED");

  return {
    assessment: { updatedAt: typeof review?.updatedAt === "number" ? review.updatedAt : null, scoredCount, totalCount: items.length },
    timeAudit: { recordedDays, monthKey: monthKey() },
    resetDay: { completedAt: typeof completed?.completedAt === "number" ? completed.completedAt : null, title: typeof completed?.title === "string" ? completed.title : null },
  };
}
