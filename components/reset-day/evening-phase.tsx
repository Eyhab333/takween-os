"use client";

import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { EVENING_QUESTIONS, type ResetDaySession } from "@/lib/reset-day";
import { completeResetDayEvening, saveResetDayEveningProgress } from "@/lib/reset-day-actions";

type SaveState = "idle" | "saving" | "saved" | "error";

function contextIds(questionId: string) {
  if (questionId === "evening_stuck_reason_01" || questionId === "evening_real_enemy_02") return ["daytime_avoidance_01", "daytime_direction_03", "daytime_identity_05"];
  if (questionId === "evening_antivision_summary_03") return ["morning_anti_vision_01", "morning_anti_vision_03", "morning_anti_vision_06"];
  if (questionId === "evening_vision_summary_04" || questionId.startsWith("evening_year") || questionId.startsWith("evening_month") || questionId.startsWith("evening_daily")) return ["morning_initial_vision_01", "morning_initial_vision_02", "morning_initial_vision_03"];
  return [];
}

export function EveningPhase({ tenantId, session, onBack }: { tenantId: string; session: ResetDaySession; onBack: () => void }) {
  const [answers, setAnswers] = useState(session.eveningAnswers);
  const [index, setIndex] = useState(Math.min(Math.max(session.currentEveningQuestion, 0), EVENING_QUESTIONS.length - 1));
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [finishing, setFinishing] = useState(false);
  const answersRef = useRef(answers);
  const indexRef = useRef(index);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const nextIndex = Math.min(Math.max(session.currentEveningQuestion, 0), EVENING_QUESTIONS.length - 1);
    setAnswers(session.eveningAnswers);
    setIndex(nextIndex);
    answersRef.current = session.eveningAnswers;
    indexRef.current = nextIndex;
    dirtyRef.current = false;
  }, [session.id]);

  const persist = useCallback(async (nextAnswers: Record<string, string>, nextIndex: number) => {
    setSaveState("saving");
    try {
      await saveResetDayEveningProgress({ tenantId, sessionId: session.id, eveningAnswers: nextAnswers, currentEveningQuestion: nextIndex });
      if (answersRef.current === nextAnswers && indexRef.current === nextIndex) dirtyRef.current = false;
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }, [session.id, tenantId]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (dirtyRef.current) void persist(answersRef.current, indexRef.current);
  }, [persist]);

  function updateAnswer(event: ChangeEvent<HTMLTextAreaElement>) {
    const id = EVENING_QUESTIONS[index].id;
    const next = { ...answersRef.current, [id]: event.target.value };
    answersRef.current = next;
    dirtyRef.current = true;
    setAnswers(next);
    setSaveState("saving");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => { timerRef.current = null; void persist(next, indexRef.current); }, 800);
  }

  async function moveTo(nextIndex: number) {
    if (timerRef.current) clearTimeout(timerRef.current);
    indexRef.current = nextIndex;
    setIndex(nextIndex);
    await persist(answersRef.current, nextIndex);
  }

  async function finishEvening() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setFinishing(true);
    try {
      await completeResetDayEvening({ tenantId, sessionId: session.id, eveningAnswers: answersRef.current, currentEveningQuestion: index });
      dirtyRef.current = false;
    } catch {
      setSaveState("error");
    } finally {
      setFinishing(false);
    }
  }

  const question = EVENING_QUESTIONS[index];
  const context = useMemo(() => contextIds(question.id).map((id) => ({ id, answer: session.eveningAnswers[id] || session.daytimeAnswers[id] || session.answers[id] || "" })).filter((item) => item.answer.trim()), [question.id, session.answers, session.daytimeAnswers, session.eveningAnswers]);
  const isLast = index === EVENING_QUESTIONS.length - 1;

  return (
    <section dir="rtl" className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground"><button type="button" onClick={onBack} className="hover:text-foreground">العودة إلى الجلسة</button><span>{saveState === "saving" ? "جارٍ الحفظ..." : saveState === "saved" ? "تم الحفظ" : saveState === "error" ? "تعذر الحفظ" : ""}</span></div>
      <Card><CardHeader className="space-y-3"><div className="flex justify-between text-sm text-muted-foreground"><span>المساء — صهر الاستبصار</span><span>محطة {index + 1} من {EVENING_QUESTIONS.length}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${((index + 1) / EVENING_QUESTIONS.length) * 100}%` }} /></div><CardTitle className="text-xl leading-relaxed sm:text-2xl">{question.text}</CardTitle></CardHeader><CardContent className="space-y-4">
        {context.length > 0 && <details className="rounded-md border bg-muted/30 p-3 text-sm"><summary className="cursor-pointer font-medium">تذكير من إجاباتك السابقة</summary><div className="mt-3 space-y-3 text-muted-foreground">{context.map((item) => <p key={item.id}>{item.answer}</p>)}</div></details>}
        <Textarea value={answers[question.id] ?? ""} onChange={updateAnswer} placeholder="اكتب ما اتضح لك الآن…" className="min-h-56 resize-y text-base leading-8" />
        <div className="flex flex-wrap justify-between gap-2"><Button type="button" variant="outline" onClick={() => void moveTo(index - 1)} disabled={index === 0 || saveState === "saving"}><ArrowRight />السابق</Button>{isLast ? <Button type="button" onClick={() => void finishEvening()} disabled={finishing || saveState === "saving"}><Check />{finishing ? "جارٍ الانتقال..." : "الانتقال إلى خريطة المسار"}</Button> : <Button type="button" onClick={() => void moveTo(index + 1)} disabled={saveState === "saving"}>التالي<ArrowLeft /></Button>}</div>
      </CardContent></Card>
    </section>
  );
}
