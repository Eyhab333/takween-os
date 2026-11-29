"use client";

import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, CircleCheck, Clock3, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  DAYTIME_INTERRUPTION_QUESTIONS,
  DAYTIME_WALK_QUESTIONS,
  DEFAULT_DAYTIME_TIMES,
  type ResetDayQuestion,
  type ResetDaySession,
} from "@/lib/reset-day";
import {
  completeResetDayDaytime,
  saveResetDayDaytimeProgress,
} from "@/lib/reset-day-actions";

type SaveState = "idle" | "saving" | "saved" | "error";

function isAnswered(answers: Record<string, string>, id: string) {
  return Boolean(answers[id]?.trim());
}

export function DaytimePhase({ tenantId, session, onBack }: { tenantId: string; session: ResetDaySession; onBack: () => void }) {
  const [answers, setAnswers] = useState(session.daytimeAnswers);
  const [skipped, setSkipped] = useState(session.daytimeSkipped);
  const [activeId, setActiveId] = useState<string | null>(session.currentDaytimePrompt);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [finishing, setFinishing] = useState(false);
  const answersRef = useRef(answers);
  const skippedRef = useRef(skipped);
  const activeRef = useRef(activeId);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setAnswers(session.daytimeAnswers);
    setSkipped(session.daytimeSkipped);
    setActiveId(session.currentDaytimePrompt);
    answersRef.current = session.daytimeAnswers;
    skippedRef.current = session.daytimeSkipped;
    activeRef.current = session.currentDaytimePrompt;
    dirtyRef.current = false;
  }, [session.id]);

  const persist = useCallback(async (nextAnswers: Record<string, string>, nextSkipped: Record<string, boolean>, nextActive: string | null) => {
    setSaveState("saving");
    try {
      await saveResetDayDaytimeProgress({ tenantId, sessionId: session.id, daytimeAnswers: nextAnswers, daytimeSkipped: nextSkipped, currentDaytimePrompt: nextActive });
      if (answersRef.current === nextAnswers && skippedRef.current === nextSkipped && activeRef.current === nextActive) dirtyRef.current = false;
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }, [session.id, tenantId]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (dirtyRef.current) void persist(answersRef.current, skippedRef.current, activeRef.current);
  }, [persist]);

  function scheduleSave(nextAnswers = answersRef.current, nextSkipped = skippedRef.current, nextActive = activeRef.current) {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void persist(nextAnswers, nextSkipped, nextActive);
    }, 800);
  }

  async function openPrompt(id: string) {
    const nextActive = id;
    activeRef.current = nextActive;
    setActiveId(nextActive);
    dirtyRef.current = true;
    await persist(answersRef.current, skippedRef.current, nextActive);
  }

  function updateAnswer(event: ChangeEvent<HTMLTextAreaElement>) {
    if (!activeId) return;
    const nextAnswers = { ...answersRef.current, [activeId]: event.target.value };
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);
    dirtyRef.current = true;
    setSaveState("saving");
    scheduleSave(nextAnswers);
  }

  function toggleSkip() {
    if (!activeId) return;
    const nextSkipped = { ...skippedRef.current, [activeId]: !skippedRef.current[activeId] };
    skippedRef.current = nextSkipped;
    setSkipped(nextSkipped);
    dirtyRef.current = true;
    void persist(answersRef.current, nextSkipped, activeRef.current);
  }

  async function finishDaytime() {
    const missing = DAYTIME_INTERRUPTION_QUESTIONS.filter((prompt) => !isAnswered(answersRef.current, prompt.id));
    if (missing.length > 0 && !window.confirm(`بقيت ${missing.length} وقفات بلا إجابة. هل تريد إنهاء مرحلة النهار الآن؟`)) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setFinishing(true);
    try {
      await completeResetDayDaytime({ tenantId, sessionId: session.id, daytimeAnswers: answersRef.current, daytimeSkipped: skippedRef.current });
      dirtyRef.current = false;
    } catch {
      setSaveState("error");
    } finally {
      setFinishing(false);
    }
  }

  const activePrompt = useMemo(
    () => [...DAYTIME_INTERRUPTION_QUESTIONS, ...DAYTIME_WALK_QUESTIONS].find((prompt) => prompt.id === activeId) ?? null,
    [activeId],
  );
  const completedMain = DAYTIME_INTERRUPTION_QUESTIONS.filter((prompt) => isAnswered(answers, prompt.id)).length;
  const nextPrompt = DAYTIME_INTERRUPTION_QUESTIONS.find((prompt) => !isAnswered(answers, prompt.id)) ?? null;
  const times = { ...DEFAULT_DAYTIME_TIMES, ...session.daytimeTimes };

  if (activePrompt) {
    const isOptional = DAYTIME_WALK_QUESTIONS.some((prompt) => prompt.id === activePrompt.id);
    return (
      <section className="mx-auto max-w-2xl space-y-4" dir="rtl">
        <div className="flex items-center justify-between text-sm text-muted-foreground"><button type="button" onClick={() => setActiveId(null)} className="hover:text-foreground">العودة إلى وقفات النهار</button><span>{saveState === "saving" ? "جارٍ الحفظ..." : saveState === "saved" ? "تم الحفظ" : saveState === "error" ? "تعذر الحفظ" : ""}</span></div>
        <Card>
          <CardHeader><CardDescription>{isOptional ? "أثناء المشي أو التنقل" : `وقفة النهار${times[activePrompt.id] ? ` · ${times[activePrompt.id]}` : ""}`}</CardDescription><CardTitle className="text-xl leading-relaxed sm:text-2xl">{activePrompt.text}</CardTitle></CardHeader>
          <CardContent className="space-y-4"><Textarea value={answers[activePrompt.id] ?? ""} onChange={updateAnswer} placeholder="لاحظ ما يحدث الآن، ثم اكتب ما تراه…" className="min-h-56 resize-y text-base leading-8" />
            <div className="flex flex-wrap justify-between gap-2"><Button type="button" variant="outline" onClick={() => setActiveId(null)}><ArrowRight />عودة</Button><Button type="button" variant={skipped[activePrompt.id] ? "default" : "outline"} onClick={toggleSkip}><SkipForward />{skipped[activePrompt.id] ? "أعيدت إلى القائمة" : "تجاوز والعودة لاحقًا"}</Button></div>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <main dir="rtl" className="mx-auto max-w-3xl space-y-5 pb-20">
      <header className="space-y-1"><p className="text-sm text-primary">النهار — مقاطعة الطيار الآلي</p><h1 className="text-2xl font-bold">وقفة صغيرة تغيّر اتجاه اليوم</h1><p className="text-sm text-muted-foreground">لا تحتاج إلى انتظار الوقت المقترح؛ افتح أي وقفة عندما تكون مستعدًا.</p></header>
      <Card><CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6"><div><p className="font-semibold">اكتملت {completedMain} من {DAYTIME_INTERRUPTION_QUESTIONS.length} وقفات أساسية</p><p className="mt-1 text-sm text-muted-foreground">{nextPrompt ? `الوقفة التالية: ${nextPrompt.text}` : "أكملت الوقفات الأساسية كلها."}</p></div><Button type="button" variant="outline" onClick={onBack}>العودة إلى الجلسة</Button></CardContent></Card>
      <section className="space-y-3"><h2 className="text-lg font-bold">وقفات اليوم</h2><div className="grid gap-3 sm:grid-cols-2">{DAYTIME_INTERRUPTION_QUESTIONS.map((prompt, index) => { const done = isAnswered(answers, prompt.id); return <Card key={prompt.id} className={done ? "border-primary/30" : ""}><CardContent className="space-y-3 pt-5"><div className="flex justify-between gap-2 text-sm"><span className="font-semibold">وقفة {index + 1}</span><span className="text-muted-foreground"><Clock3 className="ml-1 inline size-3" />{times[prompt.id]}</span></div><p className="text-sm leading-6">{prompt.text}</p><Button type="button" size="sm" variant={done ? "outline" : "default"} onClick={() => void openPrompt(prompt.id)}>{done ? <><CircleCheck />فتح الإجابة</> : "فتح الوقفة"}</Button></CardContent></Card>; })}</div></section>
      <section className="space-y-3"><h2 className="text-lg font-bold">أثناء المشي أو التنقل</h2><p className="text-sm text-muted-foreground">تأملات إضافية خفيفة؛ ليست مطلوبة لإكمال مرحلة النهار.</p><div className="grid gap-3 sm:grid-cols-3">{DAYTIME_WALK_QUESTIONS.map((prompt) => <Card key={prompt.id}><CardContent className="space-y-3 pt-5"><p className="text-sm leading-6">{prompt.text}</p><Button type="button" size="sm" variant="outline" onClick={() => void openPrompt(prompt.id)}>{isAnswered(answers, prompt.id) ? "مراجعة" : "فتح"}</Button></CardContent></Card>)}</div></section>
      <Button type="button" className="w-full sm:w-auto" onClick={() => void finishDaytime()} disabled={finishing}><Check />{finishing ? "جارٍ الإنهاء..." : "إنهاء مرحلة النهار"}</Button>
    </main>
  );
}
