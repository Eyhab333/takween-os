"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { EMPTY_PATH_MAP, type ResetDayPathMap, type ResetDaySession } from "@/lib/reset-day";
import { completeResetDaySession, saveResetDayPathMap } from "@/lib/reset-day-actions";

type SaveState = "idle" | "saving" | "saved" | "error";

const FIELDS: Array<{ key: keyof ResetDayPathMap; title: string; prompt: string }> = [
  { key: "antiVision", title: "الرؤية المضادة", prompt: "ما الحياة التي لا تريد أن تعيشها من جديد أو تصل إليها أبدًا؟" },
  { key: "vision", title: "الرؤية", prompt: "ما الحياة التي تريد بناءها، مع علمك أن تفاصيلها ستتطور مع الوقت؟" },
  { key: "yearGoal", title: "هدف السنة", prompt: "كيف تريد أن تكون حياتك بعد سنة حتى تعرف أنك تتحرك في الاتجاه الصحيح؟" },
  { key: "monthProject", title: "مشروع الشهر", prompt: "ما المشروع أو المهارة التي لو عملت عليها هذا الشهر ستقربك أكثر من هدف السنة؟" },
  { key: "dailyLevers", title: "الروافع اليومية", prompt: "ما الأفعال القليلة ذات الأولوية التي تحركك باستمرار نحو هذا المشروع؟" },
  { key: "constraints", title: "القيود", prompt: "ما الأشياء التي لن تسمح لها بالتضحية برؤيتك أو إفساد المسار الذي اخترته؟" },
];

function initialPathMap(session: ResetDaySession): ResetDayPathMap {
  if (session.finalPathMap) return { ...EMPTY_PATH_MAP, ...session.finalPathMap };
  return {
    antiVision: session.eveningAnswers.evening_antivision_summary_03 ?? "",
    vision: session.eveningAnswers.evening_vision_summary_04 ?? "",
    yearGoal: session.eveningAnswers.evening_year_lens_05 ?? "",
    monthProject: session.eveningAnswers.evening_month_lens_06 ?? "",
    dailyLevers: session.eveningAnswers.evening_daily_lens_07 ?? "",
    constraints: "",
  };
}

export function PathMapPhase({ tenantId, session, onBack }: { tenantId: string; session: ResetDaySession; onBack: () => void }) {
  const [pathMap, setPathMap] = useState<ResetDayPathMap>(() => initialPathMap(session));
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [finishing, setFinishing] = useState(false);
  const mapRef = useRef(pathMap);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const next = initialPathMap(session);
    setPathMap(next);
    mapRef.current = next;
    dirtyRef.current = false;
  }, [session.id]);

  const persist = useCallback(async (next: ResetDayPathMap) => {
    setSaveState("saving");
    try {
      await saveResetDayPathMap({ tenantId, sessionId: session.id, finalPathMap: next });
      if (mapRef.current === next) dirtyRef.current = false;
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }, [session.id, tenantId]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (dirtyRef.current) void persist(mapRef.current);
  }, [persist]);

  function updateField(key: keyof ResetDayPathMap, value: string) {
    const next = { ...mapRef.current, [key]: value };
    mapRef.current = next;
    setPathMap(next);
    dirtyRef.current = true;
    setSaveState("saving");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => { timerRef.current = null; void persist(next); }, 800);
  }

  async function complete() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setFinishing(true);
    try {
      await completeResetDaySession({ tenantId, sessionId: session.id, finalPathMap: mapRef.current });
      dirtyRef.current = false;
    } catch {
      setSaveState("error");
    } finally {
      setFinishing(false);
    }
  }

  return (
    <main dir="rtl" className="mx-auto max-w-3xl space-y-5 pb-20">
      <header className="space-y-1"><p className="text-sm text-primary">خلاصة اليوم</p><h1 className="text-2xl font-bold">خريطة المسار</h1><p className="text-sm leading-7 text-muted-foreground">هذه ليست بداية جديدة من الصفر؛ صيغت القيم الأولية من إجاباتك، ويمكنك تنقيحها حتى تصبح خريطتك الخاصة.</p></header>
      <div className="flex justify-between gap-3 text-sm text-muted-foreground"><button type="button" onClick={onBack} className="hover:text-foreground">العودة إلى الجلسة</button><span>{saveState === "saving" ? "جارٍ الحفظ..." : saveState === "saved" ? "تم الحفظ" : saveState === "error" ? "تعذر الحفظ" : ""}</span></div>
      <div className="space-y-4">{FIELDS.map((field) => <Card key={field.key}><CardHeader><CardTitle>{field.title}</CardTitle><CardDescription>{field.prompt}</CardDescription></CardHeader><CardContent><Textarea value={pathMap[field.key]} onChange={(event) => updateField(field.key, event.target.value)} className="min-h-32 resize-y leading-7" /></CardContent></Card>)}</div>
      <Button type="button" className="w-full sm:w-auto" onClick={() => void complete()} disabled={finishing || saveState === "saving"}><Check />{finishing ? "جارٍ الإكمال..." : "إكمال يوم إعادة ضبط المسار"}</Button>
    </main>
  );
}
