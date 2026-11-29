"use client";

import { useEffect, useState } from "react";
import { Copy, Target } from "lucide-react";
import { doc, getDoc } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/firebase";
import {
  DAYTIME_INTERRUPTION_QUESTIONS,
  DAYTIME_WALK_QUESTIONS,
  EMPTY_PATH_MAP,
  EVENING_QUESTIONS,
  MORNING_QUESTIONS,
  type ResetDayPathMap,
  type ResetDayQuestion,
  type ResetDaySession,
} from "@/lib/reset-day";
import { copyResetDayMonthProjectToFocus, copyResetDayVisionToCompass } from "@/lib/reset-day-actions";

const PATH_LABELS: Array<[keyof ResetDayPathMap, string]> = [
  ["antiVision", "الرؤية المضادة"], ["vision", "الرؤية"], ["yearGoal", "هدف السنة"], ["monthProject", "مشروع الشهر"], ["dailyLevers", "الروافع اليومية"], ["constraints", "القيود"],
];

function AnswerSection({ title, questions, answers }: { title: string; questions: ResetDayQuestion[]; answers: Record<string, string> }) {
  const answered = questions.filter((question) => answers[question.id]?.trim());
  return <details className="rounded-lg border p-4"><summary className="cursor-pointer font-semibold">{title} <span className="text-sm font-normal text-muted-foreground">({answered.length})</span></summary><div className="mt-4 space-y-4">{answered.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد إجابات محفوظة.</p> : answered.map((question) => <div key={question.id}><p className="text-sm font-medium">{question.text}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{answers[question.id]}</p></div>)}</div></details>;
}

export function CompletedSession({ tenantId, session, onBack }: { tenantId: string; session: ResetDaySession; onBack: () => void }) {
  const [compassVision, setCompassVision] = useState("");
  const [focusTitle, setFocusTitle] = useState("");
  const [busy, setBusy] = useState<"vision" | "focus" | null>(null);
  const [message, setMessage] = useState("");
  const pathMap = { ...EMPTY_PATH_MAP, ...(session.finalPathMap ?? {}) };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const snapshot = await getDoc(doc(db, "users", tenantId));
      if (cancelled || !snapshot.exists()) return;
      const data = snapshot.data();
      setCompassVision(typeof data.compass?.vision === "string" ? data.compass.vision : "");
      setFocusTitle(typeof data.focusCurrent?.title === "string" ? data.focusCurrent.title : "");
    })();
    return () => { cancelled = true; };
  }, [tenantId]);

  async function copyVision() {
    if (!pathMap.vision.trim()) return;
    if (compassVision.trim() && !window.confirm("لديك رؤية موجودة في البوصلة. هل تريد استبدالها؟")) return;
    setBusy("vision");
    setMessage("");
    try {
      await copyResetDayVisionToCompass({ tenantId, vision: pathMap.vision });
      setCompassVision(pathMap.vision);
      setMessage("تم نسخ الرؤية إلى البوصلة.");
    } catch { setMessage("تعذر نسخ الرؤية."); } finally { setBusy(null); }
  }

  async function copyFocus() {
    if (!pathMap.monthProject.trim()) return;
    if (focusTitle.trim() && !window.confirm("لديك تركيز حالي موجود. هل تريد استبداله؟")) return;
    setBusy("focus");
    setMessage("");
    try {
      await copyResetDayMonthProjectToFocus({ tenantId, monthProject: pathMap.monthProject, dailyLevers: pathMap.dailyLevers });
      setFocusTitle(pathMap.monthProject);
      setMessage("تم تعيين مشروع الشهر كالتركيز الحالي.");
    } catch { setMessage("تعذر تحديث التركيز الحالي."); } finally { setBusy(null); }
  }

  return <main dir="rtl" className="mx-auto max-w-3xl space-y-5 pb-20"><header className="space-y-1"><p className="text-sm text-primary">جلسة مكتملة</p><h1 className="text-2xl font-bold">{session.title}</h1><p className="text-sm text-muted-foreground">{session.sessionDate}</p></header><Button type="button" variant="outline" onClick={onBack}>العودة إلى الجلسات</Button>
    <Card><CardHeader><CardTitle>خريطة المسار</CardTitle></CardHeader><CardContent className="space-y-5">{PATH_LABELS.map(([key, label]) => <div key={key}><p className="font-semibold">{label}</p><p className="mt-1 whitespace-pre-wrap leading-7 text-muted-foreground">{pathMap[key] || "—"}</p></div>)}</CardContent></Card>
    <Card><CardHeader><CardTitle>استخدم هذه النتائج في خطتك</CardTitle></CardHeader><CardContent className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={() => void copyVision()} disabled={!pathMap.vision.trim() || busy !== null}><Copy />{busy === "vision" ? "جارٍ النسخ..." : "نسخ إلى الرؤية في البوصلة"}</Button><Button type="button" variant="outline" onClick={() => void copyFocus()} disabled={!pathMap.monthProject.trim() || busy !== null}><Target />{busy === "focus" ? "جارٍ التحديث..." : "استخدامه كالتركيز الحالي"}</Button>{message && <p className="w-full text-sm text-muted-foreground">{message}</p>}</CardContent></Card>
    <section className="space-y-3"><h2 className="text-xl font-bold">المراحل</h2><AnswerSection title="الصباح" questions={MORNING_QUESTIONS} answers={session.answers} /><AnswerSection title="النهار" questions={[...DAYTIME_INTERRUPTION_QUESTIONS, ...DAYTIME_WALK_QUESTIONS]} answers={session.daytimeAnswers} /><AnswerSection title="المساء" questions={EVENING_QUESTIONS} answers={session.eveningAnswers} /></section>
  </main>;
}
