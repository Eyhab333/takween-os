"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { ArrowRight, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QuranSevenDayHizb } from "@/components/special/quran-seven-day-hizb";
import { auth, db } from "@/lib/firebase";
import { AYAH_COUNTS, QURAN_LAST } from "@/lib/quran-data";
import { ensureTadabburQuranReview, QURAN_REVIEW_BLOCK_ID } from "@/lib/quran-review-actions";

type ReviewEntry = {
  id: string;
  locked: boolean;
  runNumber: number;
  startSurah: number;
  startAyah: number;
  endSurah: number | null;
  endAyah: number | null;
  timestampMs: number | null;
  doneAt: number | null;
};

type DayTotal = { dateKey: string; label: string; ayahs: number };

function toEntry(id: string, data: Record<string, unknown>): ReviewEntry | null {
  if (
    data.archived === true || data.kind !== "quran_review_entry" || data.locked !== true ||
    typeof data.runNumber !== "number" || typeof data.startSurah !== "number" ||
    typeof data.startAyah !== "number" || typeof data.endSurah !== "number" || typeof data.endAyah !== "number"
  ) return null;
  return {
    id,
    locked: true,
    runNumber: data.runNumber,
    startSurah: data.startSurah,
    startAyah: data.startAyah,
    endSurah: data.endSurah,
    endAyah: data.endAyah,
    timestampMs: typeof data.timestampMs === "number" ? data.timestampMs : null,
    doneAt: typeof data.doneAt === "number" ? data.doneAt : null,
  };
}

function entryDate(entry: ReviewEntry) {
  const value = entry.timestampMs ?? entry.doneAt;
  return value && Number.isFinite(value) ? new Date(value) : null;
}

function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function rangeAyahCount(entry: ReviewEntry) {
  if (entry.endSurah === null || entry.endAyah === null) return null;
  if (entry.startSurah > entry.endSurah || entry.startSurah < 1 || entry.endSurah > AYAH_COUNTS.length) return null;
  if (entry.startSurah === entry.endSurah) return entry.endAyah - entry.startAyah + 1;
  let count = AYAH_COUNTS[entry.startSurah - 1] - entry.startAyah + 1;
  for (let surah = entry.startSurah + 1; surah < entry.endSurah; surah += 1) count += AYAH_COUNTS[surah - 1];
  return count + entry.endAyah;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "short" }).format(date);
}

function elapsedDays(start: Date, end: Date) {
  const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.max(1, Math.floor((endUtc - startUtc) / 86_400_000) + 1);
}

export default function QuranReviewReportsPage() {
  const [uid, setUid] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState<ReviewEntry[]>([]);
  const [selectedRun, setSelectedRun] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (!user) { setUid(null); setEntries([]); setLoading(false); return; }
      setLoading(true); setError(null);
      try {
        await ensureTadabburQuranReview(user.uid);
        if (!cancelled) setUid(user.uid);
      } catch {
        if (!cancelled) setError("تعذر تجهيز بيانات المراجعة. حاول مرة أخرى.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    });
    return () => { cancelled = true; unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!uid) return;
    const nodesRef = collection(db, "tenants", uid, "nodes");
    return onSnapshot(query(nodesRef, where("parentId", "==", QURAN_REVIEW_BLOCK_ID)), (snapshot) => {
      setEntries(snapshot.docs.map((item) => toEntry(item.id, item.data() as Record<string, unknown>)).filter((item): item is ReviewEntry => item !== null));
    }, () => setError("تعذر تحميل بيانات التقارير. حاول مرة أخرى."));
  }, [uid]);

  const runs = useMemo(() => [...new Set(entries.map((entry) => entry.runNumber))].sort((a, b) => b - a), [entries]);
  useEffect(() => { if (!selectedRun && runs.length) setSelectedRun(String(runs[0])); }, [runs, selectedRun]);
  const runNumber = Number(selectedRun);
  const selectedEntries = useMemo(() => entries.filter((entry) => entry.runNumber === runNumber), [entries, runNumber]);
  const completedEntry = useMemo(() => selectedEntries.find((entry) => entry.endSurah === QURAN_LAST.surah && entry.endAyah === QURAN_LAST.ayah) ?? null, [selectedEntries]);
  const dailyTotals = useMemo(() => {
    const grouped = new Map<string, DayTotal>();
    selectedEntries.forEach((entry) => {
      const date = entryDate(entry);
      const ayahs = rangeAyahCount(entry);
      if (!date || !ayahs || ayahs < 1) return;
      const key = dateKey(date);
      const current = grouped.get(key) ?? { dateKey: key, label: formatDate(date), ayahs: 0 };
      grouped.set(key, { ...current, ayahs: current.ayahs + ayahs });
    });
    return [...grouped.values()].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [selectedEntries]);
  const summary = useMemo(() => {
    if (dailyTotals.length === 0) return null;
    const start = new Date(`${dailyTotals[0].dateKey}T12:00:00`);
    const completionDate = completedEntry ? entryDate(completedEntry) : null;
    const ongoing = !completionDate;
    const end = completionDate ?? new Date();
    return { start, end, ongoing, days: elapsedDays(start, end) };
  }, [completedEntry, dailyTotals]);
  const maxAyahs = Math.max(...dailyTotals.map((day) => day.ayahs), 1);

  if (loading) return <div className="text-muted-foreground">جارٍ التحميل...</div>;
  if (!uid) return <div dir="rtl" className="text-muted-foreground">سجّل الدخول.</div>;

  return <main dir="rtl" className="mx-auto w-full max-w-4xl space-y-5 px-4 pb-20 sm:px-6"><header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">تقارير مراجعة القرآن</h1><p className="mt-1 text-sm text-muted-foreground">يعرض التقرير النشاط المؤرخ فعليًا فقط.</p></div><Button asChild variant="outline"><Link href="/ibadah"><ArrowRight />العودة للمراجعة</Link></Button></header>
    {error && <p className="text-sm text-destructive">{error}</p>}
    {runs.length === 0 ? <Card><CardContent className="pt-6 text-sm text-muted-foreground">لا توجد مراجعات مكتملة كافية لإعداد تقرير بعد.</CardContent></Card> : <><label className="grid max-w-xs gap-1.5 text-sm font-medium"><span>الختمة</span><select value={selectedRun} onChange={(event) => setSelectedRun(event.target.value)} className="h-9 rounded-md border bg-background px-3 text-sm">{runs.map((run) => <option key={run} value={run}>الختمة {run}{entries.some((entry) => entry.runNumber === run && entry.endSurah === QURAN_LAST.surah && entry.endAyah === QURAN_LAST.ayah) ? " — مكتملة" : " — مستمرة"}</option>)}</select></label>
      <QuranSevenDayHizb />
      {!summary ? <Card><CardContent className="pt-6 text-sm text-muted-foreground">لا توجد تواريخ نشاط فعلية كافية لهذه الختمة. لن نُنشئ أيامًا أو نشاطًا غير مسجلين.</CardContent></Card> : <><Card><CardHeader><CardTitle>{summary.ongoing ? "ختمة مستمرة" : "ملخص الختمة"}</CardTitle><CardDescription>{summary.ongoing ? "محسوب من أول نشاط مؤرخ حتى اليوم." : "محسوب من أول نشاط مؤرخ حتى تاريخ إتمام الختمة."}</CardDescription></CardHeader><CardContent><p className="text-3xl font-bold">{summary.days} يومًا</p><p className="mt-1 text-sm text-muted-foreground">من {formatDate(summary.start)} إلى {summary.ongoing ? "اليوم" : formatDate(summary.end)}</p></CardContent></Card>
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><BarChart3 className="size-5" />المراجعة اليومية</CardTitle><CardDescription>الكمية محسوبة بالآيات من نطاقات المراجعة المحفوظة.</CardDescription></CardHeader><CardContent>{dailyTotals.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد بيانات يومية صالحة للعرض.</p> : <div className="overflow-x-auto"><div className="flex min-w-max items-end gap-3 px-1 pt-6" style={{ minHeight: "15rem" }}>{dailyTotals.map((day) => <div key={day.dateKey} className="flex w-14 flex-col items-center gap-2"><span className="text-xs font-medium">{day.ayahs}</span><div className="flex h-40 w-full items-end rounded-sm bg-muted"><div className="w-full rounded-sm bg-primary" style={{ height: `${Math.max(6, (day.ayahs / maxAyahs) * 100)}%` }} title={`${day.ayahs} آية`} /></div><span className="text-center text-xs text-muted-foreground">{day.label}</span></div>)}</div></div>}</CardContent></Card>
      </>}</>}
  </main>;
}


