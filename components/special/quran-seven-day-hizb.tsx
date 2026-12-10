"use client";

import { ArrowLeft, CheckCircle2, ChevronDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const SEVEN_DAY_DIVISIONS = [
  { day: "الأول", start: "الفاتحة", end: "النساء" },
  { day: "الثاني", start: "المائدة", end: "التوبة" },
  { day: "الثالث", start: "يونس", end: "النحل" },
  { day: "الرابع", start: "الإسراء", end: "الفرقان" },
  { day: "الخامس", start: "الشعراء", end: "يس" },
  { day: "السادس", start: "الصافات", end: "الحجرات" },
  { day: "السابع", start: "ق", end: "الناس" },
];

export function QuranSevenDayHizb() {
  return (
    <Collapsible className="rounded-xl border bg-card">
      <CollapsibleTrigger className="group flex w-full items-center justify-between gap-4 rounded-xl p-4 text-right transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            تحزيب الصحابة للقرآن الكريم
          </p>
          <h2 className="text-lg font-bold">ختمة في سبعة أيام</h2>
          <p className="text-sm text-muted-foreground">
            تقسيم القرآن إلى سبعة أوراد، لختمه في أسبوع.
          </p>
        </div>
        <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>

      <CollapsibleContent className="data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0">
        <CardContent className="space-y-2 border-t pt-4">
          {SEVEN_DAY_DIVISIONS.map((division, index) => (
            <div
              key={division.day}
              className="flex items-center gap-3 rounded-lg border bg-muted/30 px-3 py-2.5"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground">
                  اليوم {division.day}
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
                  <span>سورة {division.start}</span>
                  <ArrowLeft className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>نهاية سورة {division.end}</span>
                </p>
              </div>
              {index === SEVEN_DAY_DIVISIONS.length - 1 ? (
                <CheckCircle2 className="size-4 shrink-0 text-primary" aria-label="إتمام الختمة" />
              ) : null}
            </div>
          ))}
          <p className="pt-2 text-xs text-muted-foreground">
            كل ورد يبدأ بسورة وينتهي بنهاية سورة، دون تقسيم السور.
          </p>
        </CardContent>
      </CollapsibleContent>
    </Collapsible>
  );
}
