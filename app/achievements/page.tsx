"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, getDocs, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { ChevronDown, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { auth, db } from "@/lib/firebase";
import { ensureAspectsTemplate } from "@/lib/templates/aspects";
import { archiveAchievement, saveAchievement, type AchievementDateKind, type AchievementInput } from "@/lib/achievement-actions";

type Aspect = { id: string; title: string; orderKey: string };
type Achievement = AchievementInput & { id: string; createdAt: number; updatedAt: number };

const EMPTY_INPUT: AchievementInput = {
  title: "", aspectId: "", dateKind: "none", dateKey: "", year: "", description: "", effort: "", impact: "", proud: false,
};

function achievementFromSnapshot(id: string, data: Record<string, unknown>): Achievement | null {
  if (data.archived === true || typeof data.title !== "string" || typeof data.aspectId !== "string") return null;
  const kind: AchievementDateKind = data.dateKind === "full" || data.dateKind === "year" ? data.dateKind : "none";
  return {
    id,
    title: data.title,
    aspectId: data.aspectId,
    dateKind: kind,
    dateKey: typeof data.dateKey === "string" ? data.dateKey : "",
    year: typeof data.year === "string" ? data.year : "",
    description: typeof data.description === "string" ? data.description : "",
    effort: typeof data.effort === "string" ? data.effort : "",
    impact: typeof data.impact === "string" ? data.impact : "",
    proud: data.proud === true,
    createdAt: typeof data.createdAt === "number" ? data.createdAt : 0,
    updatedAt: typeof data.updatedAt === "number" ? data.updatedAt : 0,
  };
}

function dateLabel(achievement: Achievement) {
  if (achievement.dateKind === "year" && achievement.year) return achievement.year;
  if (achievement.dateKind === "full" && achievement.dateKey) {
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", { dateStyle: "medium" }).format(new Date(`${achievement.dateKey}T12:00:00`));
  }
  return "";
}

export default function AchievementsPage() {
  const [uid, setUid] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [aspects, setAspects] = useState<Aspect[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [search, setSearch] = useState("");
  const [aspectFilter, setAspectFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Achievement | null>(null);
  const [form, setForm] = useState<AchievementInput>(EMPTY_INPUT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (!user) {
        setUid(null); setAspects([]); setAchievements([]); setLoading(false); return;
      }
      setLoading(true); setError(null);
      try {
        await ensureAspectsTemplate(user.uid);
        const nodesRef = collection(db, "tenants", user.uid, "nodes");
        const snapshot = await getDocs(query(nodesRef, where("parentId", "==", "asp_sec_main"), where("type", "==", "card"), where("archived", "==", false), orderBy("orderKey")));
        if (cancelled) return;
        setUid(user.uid);
        setAspects(snapshot.docs.map((item) => {
          const data = item.data();
          return { id: item.id, title: typeof data.title === "string" ? data.title : "جانب بلا عنوان", orderKey: typeof data.orderKey === "string" ? data.orderKey : item.id };
        }));
      } catch {
        if (!cancelled) setError("تعذر تحميل الجوانب. حاول مرة أخرى.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    });
    return () => { cancelled = true; unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!uid) return;
    const achievementsRef = collection(db, "tenants", uid, "achievements");
    return onSnapshot(achievementsRef, (snapshot) => {
      setAchievements(snapshot.docs.map((item) => achievementFromSnapshot(item.id, item.data() as Record<string, unknown>)).filter((item): item is Achievement => item !== null));
    }, () => setError("تعذر تحميل الإنجازات. حاول مرة أخرى."));
  }, [uid]);

  const aspectById = useMemo(() => new Map(aspects.map((aspect) => [aspect.id, aspect])), [aspects]);
  const filtered = useMemo(() => {
    const queryText = search.trim().toLowerCase();
    return achievements.filter((achievement) => {
      if (aspectFilter !== "all" && achievement.aspectId !== aspectFilter) return false;
      if (!queryText) return true;
      const haystack = [achievement.title, achievement.description, achievement.effort, achievement.impact, aspectById.get(achievement.aspectId)?.title ?? ""].join(" ").toLowerCase();
      return haystack.includes(queryText);
    }).sort((a, b) => Number(b.proud) - Number(a.proud) || b.updatedAt - a.updatedAt);
  }, [achievements, aspectById, aspectFilter, search]);
  const proudAchievements = useMemo(() => filtered.filter((achievement) => achievement.proud), [filtered]);
  const groups = useMemo(() => {
    const byAspect = new Map<string, Achievement[]>();
    filtered.forEach((achievement) => byAspect.set(achievement.aspectId, [...(byAspect.get(achievement.aspectId) ?? []), achievement]));
    const known = aspects.map((aspect) => ({ aspect, achievements: byAspect.get(aspect.id) ?? [] })).filter((group) => group.achievements.length > 0);
    const unknown = [...byAspect.entries()].filter(([id]) => !aspectById.has(id)).map(([id, items]) => ({ aspect: { id, title: "جانب غير متاح", orderKey: id }, achievements: items }));
    return [...known, ...unknown];
  }, [aspects, aspectById, filtered]);

  function openAdd() {
    setEditing(null); setForm({ ...EMPTY_INPUT, aspectId: aspects[0]?.id ?? "" }); setDialogOpen(true); setError(null);
  }
  function openEdit(achievement: Achievement) {
    setEditing(achievement); setForm({ title: achievement.title, aspectId: achievement.aspectId, dateKind: achievement.dateKind, dateKey: achievement.dateKey, year: achievement.year, description: achievement.description, effort: achievement.effort, impact: achievement.impact, proud: achievement.proud }); setDialogOpen(true); setError(null);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!uid) return;
    if (!form.title.trim() || !form.aspectId) { setError("العنوان والجانب مطلوبان."); return; }
    if (form.dateKind === "full" && !form.dateKey) { setError("اختر تاريخ الإنجاز أو اختر بلا تاريخ."); return; }
    if (form.dateKind === "year" && !form.year.trim()) { setError("اكتب السنة أو اختر بلا تاريخ."); return; }
    setSaving(true); setError(null);
    try { await saveAchievement({ tenantId: uid, achievementId: editing?.id, input: form }); setDialogOpen(false); }
    catch { setError("تعذر حفظ الإنجاز. حاول مرة أخرى."); }
    finally { setSaving(false); }
  }
  async function remove(achievement: Achievement) {
    if (!uid || !window.confirm(`هل تريد حذف إنجاز «${achievement.title}»؟`)) return;
    setError(null);
    try { await archiveAchievement({ tenantId: uid, achievementId: achievement.id }); }
    catch { setError("تعذر حذف الإنجاز. حاول مرة أخرى."); }
  }

  if (loading) return <div className="text-muted-foreground">جارٍ التحميل...</div>;
  if (!uid) return <div dir="rtl" className="text-muted-foreground">سجّل الدخول.</div>;

  const achievementCard = (achievement: Achievement) => <article key={achievement.id} className="rounded-lg border bg-background/50 p-3"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{achievement.title}</h3>{achievement.proud && <span className="inline-flex items-center gap-1 text-xs text-primary"><Star className="size-3 fill-current" />إنجاز أعتز به</span>}</div>{dateLabel(achievement) && <p className="mt-1 text-xs text-muted-foreground">{dateLabel(achievement)}</p>}</div><div className="flex shrink-0"><Button type="button" variant="ghost" size="icon-sm" onClick={() => openEdit(achievement)} aria-label="تعديل"><Pencil /></Button><Button type="button" variant="ghost" size="icon-sm" onClick={() => void remove(achievement)} aria-label="حذف"><Trash2 /></Button></div></div>{achievement.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{achievement.description}</p>}{achievement.effort && <p className="mt-2 text-sm"><span className="text-muted-foreground">الجهد أو الصعوبة: </span>{achievement.effort}</p>}{achievement.impact && <p className="mt-2 text-sm"><span className="text-muted-foreground">الأثر أو الدرس: </span>{achievement.impact}</p>}</article>;

  return <main dir="rtl" className="mx-auto max-w-5xl space-y-5 pb-20"><header className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-bold">إنجازاتي السابقة</h1><p className="mt-1 text-sm text-muted-foreground">احتفظ بما أنجزته لتتذكر الأثر الذي صنعتَه في جوانب حياتك.</p></div><Button type="button" onClick={openAdd}><Plus />إضافة إنجاز</Button></header>
    <div className="flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="absolute right-3 top-3 size-4 text-muted-foreground" /><Input value={search} onChange={(event) => setSearch(event.target.value)} className="pr-9" placeholder="ابحث في إنجازاتك" /></div><select value={aspectFilter} onChange={(event) => setAspectFilter(event.target.value)} className="h-9 rounded-md border bg-background px-3 text-sm sm:w-56"><option value="all">كل الجوانب</option>{aspects.map((aspect) => <option key={aspect.id} value={aspect.id}>{aspect.title}</option>)}</select></div>
    {error && <p className="text-sm text-destructive">{error}</p>}
    {proudAchievements.length > 0 && <section className="space-y-3"><h2 className="flex items-center gap-2 text-xl font-bold"><Star className="size-5 fill-primary text-primary" />إنجازات أعتز بها</h2><div className="grid gap-3 md:grid-cols-2">{proudAchievements.map(achievementCard)}</div></section>}
    {achievements.length === 0 ? <Card><CardContent className="space-y-3 pt-6"><p className="font-medium">لا توجد إنجازات بعد.</p><p className="text-sm text-muted-foreground">ابدأ بأبسط خطوة تود أن تتذكرها لاحقًا.</p><Button type="button" onClick={openAdd}><Plus />إضافة أول إنجاز</Button></CardContent></Card> : groups.length === 0 ? <Card><CardContent className="pt-6 text-sm text-muted-foreground">لا توجد نتائج مطابقة للبحث أو التصفية.</CardContent></Card> : <section className="space-y-3">{groups.map((group) => <Collapsible key={group.aspect.id}><Card><CollapsibleTrigger asChild><button type="button" className="flex w-full items-center justify-between gap-3 px-6 py-5 text-right"><span className="font-semibold">{group.aspect.title} <span className="mr-1 text-sm font-normal text-muted-foreground">({group.achievements.length})</span></span><ChevronDown className="size-4 text-muted-foreground" /></button></CollapsibleTrigger><CollapsibleContent><CardContent className="space-y-3 border-t pt-4">{group.achievements.map(achievementCard)}</CardContent></CollapsibleContent></Card></Collapsible>)}</section>}
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}><DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto"><DialogHeader><DialogTitle>{editing ? "تعديل إنجاز" : "إضافة إنجاز"}</DialogTitle><DialogDescription>العنوان والجانب فقط مطلوبان.</DialogDescription></DialogHeader><form onSubmit={submit} className="space-y-4"><label className="grid gap-1.5 text-sm font-medium"><span>عنوان الإنجاز</span><Input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} required /></label><label className="grid gap-1.5 text-sm font-medium"><span>الجانب</span><select value={form.aspectId} onChange={(event) => setForm((current) => ({ ...current, aspectId: event.target.value }))} className="h-9 rounded-md border bg-background px-3 text-sm" required><option value="">اختر الجانب</option>{aspects.map((aspect) => <option key={aspect.id} value={aspect.id}>{aspect.title}</option>)}</select></label><div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-sm font-medium"><span>نوع التاريخ</span><select value={form.dateKind} onChange={(event) => setForm((current) => ({ ...current, dateKind: event.target.value as AchievementDateKind }))} className="h-9 rounded-md border bg-background px-3 text-sm"><option value="none">بلا تاريخ</option><option value="full">تاريخ كامل</option><option value="year">سنة فقط</option></select></label>{form.dateKind === "full" && <label className="grid gap-1.5 text-sm font-medium"><span>التاريخ</span><Input type="date" value={form.dateKey} onChange={(event) => setForm((current) => ({ ...current, dateKey: event.target.value }))} /></label>}{form.dateKind === "year" && <label className="grid gap-1.5 text-sm font-medium"><span>السنة</span><Input inputMode="numeric" value={form.year} onChange={(event) => setForm((current) => ({ ...current, year: event.target.value }))} placeholder="2024" /></label>}</div><label className="grid gap-1.5 text-sm font-medium"><span>الوصف <span className="font-normal text-muted-foreground">(اختياري)</span></span><Textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} /></label><label className="grid gap-1.5 text-sm font-medium"><span>الجهد أو الصعوبة التي تجاوزتها <span className="font-normal text-muted-foreground">(اختياري)</span></span><Textarea value={form.effort} onChange={(event) => setForm((current) => ({ ...current, effort: event.target.value }))} /></label><label className="grid gap-1.5 text-sm font-medium"><span>الأثر أو الدرس المستفاد <span className="font-normal text-muted-foreground">(اختياري)</span></span><Textarea value={form.impact} onChange={(event) => setForm((current) => ({ ...current, impact: event.target.value }))} /></label><label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.proud} onChange={(event) => setForm((current) => ({ ...current, proud: event.target.checked }))} />إنجاز أعتز به</label><DialogFooter><Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>إلغاء</Button><Button type="submit" disabled={saving}>{saving ? "جارٍ الحفظ..." : "حفظ الإنجاز"}</Button></DialogFooter></form></DialogContent></Dialog>
  </main>;
}
