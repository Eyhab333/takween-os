"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { ArrowLeft, Compass, Lightbulb, Play, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { auth, db } from "@/lib/firebase";
import { createVisionMakingJourney } from "@/lib/vision-making-actions";
import { dateLabel, journeyFromSnapshot, type VisionMakingJourney } from "@/lib/vision-making";
import { loadVisionMakingSources, type VisionMakingSources } from "@/lib/vision-making-sources";

function SourceCard({ title, description, href, detail }: { title: string; description: string; href: string; detail: string }) {
  return <Card><CardHeader><CardTitle className="text-base">{title}</CardTitle><CardDescription>{description}</CardDescription></CardHeader><CardContent className="flex items-center justify-between gap-3"><span className="text-sm text-muted-foreground">{detail}</span><Button asChild size="sm" variant="outline"><Link href={href}>فتح <ArrowLeft /></Link></Button></CardContent></Card>;
}

export function VisionMakingDashboard() {
  const [uid, setUid] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [journeys, setJourneys] = useState<VisionMakingJourney[]>([]);
  const [sources, setSources] = useState<VisionMakingSources | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false); const [exploreProgress, setExploreProgress] = useState({ scenarios: 0, aspectSummaries: 0, identityStatements: 0, dreams: 0, gaps: 0 }); const [choicesProgress, setChoicesProgress] = useState({ count: 0, activeSeason: "" });

  useEffect(() => auth.onAuthStateChanged((user) => { setUid(user?.uid ?? null); setLoading(false); }), []);
  useEffect(() => {
    if (!uid) { setJourneys([]); setSources(null); return; }
    void loadVisionMakingSources(uid).then(setSources).catch(() => setError("تعذر تحميل ملخصات الواقع الآن."));
    return onSnapshot(query(collection(db, "tenants", uid, "visionMakingJourneys"), orderBy("updatedAt", "desc"), limit(50)), (snapshot) => {
      setJourneys(snapshot.docs.map((item) => journeyFromSnapshot(item.id, item.data() as Record<string, unknown>)).filter((item): item is VisionMakingJourney => item !== null));
    }, () => setError("تعذر تحميل رحلات صناعة الرؤية."));
  }, [uid]);

  const active = useMemo(() => journeys.find((journey) => journey.status === "DRAFT") ?? null, [journeys]);
  useEffect(() => {
    if (!uid || !active) { setExploreProgress({ scenarios: 0, aspectSummaries: 0, identityStatements: 0, dreams: 0, gaps: 0 }); return; }
    const watch = (name: string, apply: (items: Record<string, unknown>[]) => void) => onSnapshot(collection(db, "tenants", uid, "visionMakingJourneys", active.id, name), (snap) => apply(snap.docs.map((item) => item.data() as Record<string, unknown>).filter((item) => item.archived !== true)));
    const unScenarios = watch("futureDayScenarios", (items) => setExploreProgress((old) => ({ ...old, scenarios: items.length })));
    const unAspects = watch("aspectExplorations", (items) => setExploreProgress((old) => ({ ...old, aspectSummaries: items.filter((item) => typeof item.summary === "string" && item.summary.trim()).length })));
    const unIdentity = watch("identityStatements", (items) => setExploreProgress((old) => ({ ...old, identityStatements: items.length })));
    const unDreams = watch("dreams", (items) => setExploreProgress((old) => ({ ...old, dreams: items.length })));
    const unGaps = watch("gapAnalysis", (items) => setExploreProgress((old) => ({ ...old, gaps: items.length })));
    return () => { unScenarios(); unAspects(); unIdentity(); unDreams(); unGaps(); };
  }, [uid, active]);
  useEffect(() => {
    if (!uid || !active) { setChoicesProgress({ count: 0, activeSeason: "" }); return; }
    const names = ["values", "lifeSeasons", "aspectPriorities", "dreamEvaluations", "boundaries", "notNowItems"];
    const counts = new Map<string, number>();
    const unsubscribers = names.map((name) => onSnapshot(collection(db, "tenants", uid, "visionMakingJourneys", active.id, name), (snap) => {
      counts.set(name, snap.docs.filter((item) => item.data().archived !== true).length);
      const season = name === "lifeSeasons" ? snap.docs.map((item) => item.data()).find((item) => item.status === "ACTIVE") : null;
      setChoicesProgress((old) => ({ count: Array.from(counts.values()).reduce((sum, count) => sum + count, 0), activeSeason: name === "lifeSeasons" ? (typeof season?.title === "string" ? season.title : "") : old.activeSeason }));
    }));
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [uid, active]);
  async function createJourney() {
    if (!uid) return;
    setCreating(true); setError(null);
    try { const id = await createVisionMakingJourney(uid, title); window.location.assign(`/vision-making/explore?journey=${id}`); }
    catch { setError("تعذر إنشاء الرحلة. حاول مرة أخرى."); setCreating(false); }
  }
  if (loading) return <p className="text-muted-foreground">جارٍ التحميل...</p>;
  if (!uid) return <main dir="rtl" className="mx-auto max-w-4xl"><p className="text-muted-foreground">سجّل الدخول.</p></main>;

  const assessmentDetail = sources?.assessment.updatedAt ? `آخر تقييم ${dateLabel(sources.assessment.updatedAt)} · ${sources.assessment.scoredCount}/${sources.assessment.totalCount || sources.assessment.scoredCount} جانبًا` : "لا يوجد تقييم محفوظ بعد";
  const timeDetail = sources?.timeAudit.recordedDays ? `تم التسجيل في ${sources.timeAudit.recordedDays} يوم هذا الشهر` : "لا توجد أيام مسجلة هذا الشهر";
  const resetDetail = sources?.resetDay.completedAt ? `آخر جلسة مكتملة ${dateLabel(sources.resetDay.completedAt)}` : "لا توجد جلسة مكتملة بعد";
  return <main dir="rtl" className="mx-auto max-w-5xl space-y-8 pb-20">
    <header className="space-y-2"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-bold">صناعة الرؤية</h1><p className="mt-2 text-muted-foreground">أفهم واقعي، وأكتشف مستقبلي، وأختار اتجاه حياتي.</p></div><Button onClick={() => setDialogOpen(true)}><Plus />ابدأ رحلة جديدة</Button></div></header>
    {active && <Card className="border-primary/40 bg-primary/5"><CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6"><div><p className="font-bold">مسودة نشطة: {active.title}</p><p className="mt-1 text-sm text-muted-foreground">آخر تحديث {dateLabel(active.updatedAt)} · {exploreProgress.scenarios + exploreProgress.aspectSummaries + exploreProgress.identityStatements + exploreProgress.dreams + exploreProgress.gaps} مخرج محفوظ</p></div><Button asChild><Link href={`/vision-making/explore?journey=${active.id}`}><Play />استكمل الاستكشاف</Link></Button></CardContent></Card>}
    {error && <p className="text-sm text-destructive">{error}</p>}
    <section className="space-y-3"><h2 className="text-xl font-bold">فهم الواقع</h2><div className="grid gap-3 md:grid-cols-3"><SourceCard title="تقييم جوانب الحياة" description="أين أنا الآن؟" href="/aspects-review" detail={assessmentDetail} /><SourceCard title="أين يذهب وقتي" description="كيف أعيش بالفعل؟" href="/time-audit" detail={timeDetail} /><SourceCard title="يوم إعادة ضبط المسار" description="ما الأنماط التي تعطل تقدمي؟" href="/reset-day" detail={resetDetail} /></div></section>
    <section className="space-y-3"><h2 className="text-xl font-bold">اكتشاف المستقبل</h2><Card className="border-primary/25"><CardHeader><CardTitle className="flex items-center gap-2"><Lightbulb className="text-primary" />استكشاف الحياة التي أريدها</CardTitle><CardDescription>المستقبل، الجوانب، الهوية، الأحلام، والفجوة. {active ? `${exploreProgress.scenarios + exploreProgress.aspectSummaries + exploreProgress.identityStatements + exploreProgress.dreams + exploreProgress.gaps} مخرج محفوظ` : ""}</CardDescription></CardHeader><CardContent><Button asChild variant="outline"><Link href={active ? `/vision-making/explore?journey=${active.id}` : "#"} onClick={(event) => { if (!active) { event.preventDefault(); setDialogOpen(true); } }}>فتح الاستكشاف <ArrowLeft /></Link></Button></CardContent></Card></section>
    <section className="grid gap-3 md:grid-cols-2"><Card className="border-primary/25"><CardHeader><CardTitle>الاختيارات الكبرى</CardTitle><CardDescription>القيم، مواسم الحياة، الأولويات، المفاضلات والحدود.</CardDescription></CardHeader><CardContent className="flex flex-wrap items-center justify-between gap-3"><span className="text-sm text-muted-foreground">{active ? `${choicesProgress.count} قرار محفوظ${choicesProgress.activeSeason ? ` · ${choicesProgress.activeSeason}` : ""}` : "ابدأ رحلة أولًا"}</span><Button asChild variant="outline" size="sm"><Link href={active ? `/vision-making/choices?journey=${active.id}` : "#"} onClick={(event) => { if (!active) { event.preventDefault(); setDialogOpen(true); } }}>فتح الاختيارات <ArrowLeft /></Link></Button></CardContent></Card><Card className="opacity-75"><CardHeader><CardTitle>صياغة الرؤية</CardTitle><CardDescription>جمع المخرجات وصناعة وثيقة الرؤية.</CardDescription></CardHeader><CardContent><span className="text-sm text-muted-foreground">ستظهر الرؤية المعتمدة هنا لاحقًا.</span></CardContent></Card></section>
    <Card><CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6"><div><p className="font-semibold">تنفيذ الرؤية</p><p className="text-sm text-muted-foreground">عندما تصبح الرؤية جاهزة، تابع تنفيذها من المساحة الحالية.</p></div><Button asChild variant="outline"><Link href="/vision"><Compass />الانتقال إلى تنفيذ الرؤية</Link></Button></CardContent></Card>
    <section className="space-y-3"><h2 className="text-xl font-bold">الرحلات السابقة</h2>{journeys.length === 0 ? <Card><CardContent className="pt-6 text-sm text-muted-foreground">لم تبدأ رحلة صناعة رؤية بعد.</CardContent></Card> : <div className="space-y-2">{journeys.map((journey) => <Card key={journey.id}><CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5"><div><p className="font-semibold">{journey.title}</p><p className="text-sm text-muted-foreground">{journey.status === "DRAFT" ? "مسودة" : journey.status === "ADOPTED" ? "معتمدة" : "مؤرشفة"} · {dateLabel(journey.updatedAt)}</p></div><Button asChild size="sm" variant="outline"><Link href={`/vision-making/explore?journey=${journey.id}`}>فتح</Link></Button></CardContent></Card>)}</div>}</section>
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}><DialogContent dir="rtl"><DialogHeader><DialogTitle>رحلة جديدة</DialogTitle><DialogDescription>العنوان اختياري، ويمكنك العودة للكتابة في أي وقت.</DialogDescription></DialogHeader><Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="مثال: رؤيتي للسنوات القادمة" /><DialogFooter><Button variant="outline" onClick={() => setDialogOpen(false)}>إلغاء</Button><Button onClick={() => void createJourney()} disabled={creating}>{creating ? "جارٍ البدء..." : "بدء الرحلة"}<Sparkles /></Button></DialogFooter></DialogContent></Dialog>
  </main>;
}




