"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import {
  ArrowRight,
  CalendarDays,
  Compass,
  Flag,
  HandHeart,
  ListChecks,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { auth, db } from "@/lib/firebase";
import {
  journeyFromSnapshot,
  type LifeSeason,
  type VisionMakingJourney,
  type VisionValue,
} from "@/lib/vision-making";
import {
  ValuesSection,
  SeasonsSection,
} from "@/components/vision-making/choices/values-seasons";
import {
  DreamEvaluationSection,
  PrioritiesSection,
} from "@/components/vision-making/choices/priorities-evaluations";
import {
  BoundariesSection,
  ChoicesSummary,
  NotNowSection,
} from "@/components/vision-making/choices/boundaries-notnow-summary";
import type { AspectInfo } from "@/components/vision-making/exploration/aspect-sections";

type SectionId =
  | "values"
  | "seasons"
  | "priorities"
  | "dreams"
  | "boundaries"
  | "notNow"
  | "summary";
const sections: {
  id: SectionId;
  title: string;
  description: string;
  icon: typeof Compass;
}[] = [
  {
    id: "values",
    title: "اكتشاف القيم الحاكمة",
    description: "ما الذي يقود قراراتي؟",
    icon: Compass,
  },
  {
    id: "seasons",
    title: "مواسم الحياة",
    description: "ما المرحلة التي أعيشها؟",
    icon: CalendarDays,
  },
  {
    id: "priorities",
    title: "ترتيب أولويات الجوانب",
    description: "أين أضع جهدي الآن؟",
    icon: ListChecks,
  },
  {
    id: "dreams",
    title: "ثمن الاختيارات",
    description: "أي الأحلام تناسب موسمي؟",
    icon: Sparkles,
  },
  {
    id: "boundaries",
    title: "غير قابل للتفاوض",
    description: "ما الذي لن أضحي به؟",
    icon: ShieldCheck,
  },
  {
    id: "notNow",
    title: "قائمة ليس الآن",
    description: "ما الذي أؤجله بوعي؟",
    icon: HandHeart,
  },
  {
    id: "summary",
    title: "وثيقة الاختيارات الكبرى",
    description: "ملخص قرارات هذه المرحلة.",
    icon: Flag,
  },
];
const valueRecord = (
  id: string,
  data: Record<string, unknown>,
): VisionValue => ({
  id,
  title: typeof data.title === "string" ? data.title : "",
  meaning: typeof data.meaning === "string" ? data.meaning : "",
  dailyAppearance:
    typeof data.dailyAppearance === "string" ? data.dailyAppearance : "",
  orderKey: typeof data.orderKey === "number" ? data.orderKey : 0,
  archived: data.archived === true,
  createdAt: 0,
  updatedAt: 0,
});
const seasonRecord = (
  id: string,
  data: Record<string, unknown>,
): LifeSeason => ({
  id,
  title: typeof data.title === "string" ? data.title : "",
  description: typeof data.description === "string" ? data.description : "",
  startDate: typeof data.startDate === "string" ? data.startDate : "",
  endDate: typeof data.endDate === "string" ? data.endDate : "",
  reviewDate: typeof data.reviewDate === "string" ? data.reviewDate : "",
  reason: typeof data.reason === "string" ? data.reason : "",
  outcomes: typeof data.outcomes === "string" ? data.outcomes : "",
  successCriteria:
    typeof data.successCriteria === "string" ? data.successCriteria : "",
  status:
    data.status === "ACTIVE" || data.status === "ARCHIVED"
      ? data.status
      : "DRAFT",
  orderKey: typeof data.orderKey === "number" ? data.orderKey : 0,
  archived: data.archived === true,
  createdAt: 0,
  updatedAt: 0,
});
export function VisionMakingChoicesClient() {
  const params = useSearchParams();
  const journeyId = params.get("journey");
  const [uid, setUid] = useState<string | null>(null);
  const [journey, setJourney] = useState<VisionMakingJourney | null>(null);
  const [aspects, setAspects] = useState<AspectInfo[]>([]);
  const [values, setValues] = useState<VisionValue[]>([]);
  const [seasons, setSeasons] = useState<LifeSeason[]>([]);
  const [active, setActive] = useState<SectionId>("values");
  const [selectedSeasonId, setSelectedSeasonId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<SectionId, number>>({
    values: 0,
    seasons: 0,
    priorities: 0,
    dreams: 0,
    boundaries: 0,
    notNow: 0,
    summary: 0,
  });
  useEffect(
    () =>
      auth.onAuthStateChanged((user) => {
        setUid(user?.uid ?? null);
        setLoading(false);
      }),
    [],
  );
  useEffect(() => {
    if (!uid || !journeyId) {
      setJourney(null);
      return;
    }
    return onSnapshot(
      doc(db, "tenants", uid, "visionMakingJourneys", journeyId),
      (snap) =>
        setJourney(
          snap.exists()
            ? journeyFromSnapshot(
                snap.id,
                snap.data() as Record<string, unknown>,
              )
            : null,
        ),
      () => setError("تعذر تحميل الرحلة."),
    );
  }, [uid, journeyId]);
  useEffect(() => {
    if (!uid) return;
    const scores: Record<string, number | null> = {};
    const notes: Record<string, string> = {};
    const unUser = onSnapshot(doc(db, "users", uid), (snap) => {
      const review = snap.data()?.aspectsCurrentReview?.items as
        | Record<string, Record<string, unknown>>
        | undefined;
      Object.entries(review ?? {}).forEach(([id, item]) => {
        scores[id] = typeof item.score === "number" ? item.score : null;
        notes[id] =
          typeof item.currentState === "string"
            ? item.currentState
            : typeof item.challenge === "string"
              ? item.challenge
              : "";
      });
    });
    const unNodes = onSnapshot(
      query(
        collection(db, "tenants", uid, "nodes"),
        orderBy("orderKey", "asc"),
      ),
      (snap) =>
        setAspects(
          snap.docs
            .map((item): Record<string, unknown> & { id: string } => ({
              id: item.id,
              ...(item.data() as Record<string, unknown>),
            }))
            .filter(
              (item) =>
                item.parentId === "asp_sec_main" &&
                item.type === "card" &&
                item.archived !== true,
            )
            .map((item) => ({
              id: item.id,
              title: typeof item.title === "string" ? item.title : "جانب",
              description:
                typeof item.description === "string" ? item.description : "",
              score: scores[item.id] ?? null,
              note: notes[item.id] ?? "",
            })),
        ),
    );
    return () => {
      unUser();
      unNodes();
    };
  }, [uid]);
  useEffect(() => {
    if (!uid || !journeyId) return;
    const unValues = onSnapshot(
      query(
        collection(
          db,
          "tenants",
          uid,
          "visionMakingJourneys",
          journeyId,
          "values",
        ),
        orderBy("orderKey", "asc"),
      ),
      (snap) =>
        setValues(
          snap.docs
            .map((item) =>
              valueRecord(item.id, item.data() as Record<string, unknown>),
            )
            .filter((item) => !item.archived),
        ),
    );
    const unSeasons = onSnapshot(
      query(
        collection(
          db,
          "tenants",
          uid,
          "visionMakingJourneys",
          journeyId,
          "lifeSeasons",
        ),
        orderBy("orderKey", "asc"),
      ),
      (snap) =>
        setSeasons(
          snap.docs
            .map((item) =>
              seasonRecord(item.id, item.data() as Record<string, unknown>),
            )
            .filter((item) => !item.archived),
        ),
    );
    const watch = (name: string, key: SectionId) =>
      onSnapshot(
        collection(db, "tenants", uid, "visionMakingJourneys", journeyId, name),
        (snap) =>
          setProgress((old) => ({
            ...old,
            [key]: snap.docs.filter((item) => item.data().archived !== true)
              .length,
          })),
      );
    const unPriorities = watch("aspectPriorities", "priorities");
    const unDreams = watch("dreamEvaluations", "dreams");
    const unBoundaries = watch("boundaries", "boundaries");
    const unNotNow = watch("notNowItems", "notNow");
    const unSummary = onSnapshot(
      doc(
        db,
        "tenants",
        uid,
        "visionMakingJourneys",
        journeyId,
        "choicesSummary",
        "summary",
      ),
      (snap) =>
        setProgress((old) => ({ ...old, summary: snap.exists() ? 1 : 0 })),
    );
    return () => {
      unValues();
      unSeasons();
      unPriorities();
      unDreams();
      unBoundaries();
      unNotNow();
      unSummary();
    };
  }, [uid, journeyId]);
  useEffect(
    () =>
      setProgress((old) => ({
        ...old,
        values: values.length,
        seasons: seasons.length,
      })),
    [values, seasons],
  );
  const activeSeason = useMemo(
    () => seasons.find((item) => item.status === "ACTIVE") ?? null,
    [seasons],
  );
  const chosenSeason =
    seasons.find((item) => item.id === selectedSeasonId) ?? activeSeason;
  const heading = sections.find((item) => item.id === active);
  if (loading) return <p className="text-muted-foreground">جارٍ التحميل...</p>;
  if (!uid)
    return (
      <main dir="rtl" className="mx-auto max-w-5xl">
        <p className="text-muted-foreground">سجّل الدخول.</p>
      </main>
    );
  if (!journeyId)
    return (
      <main dir="rtl" className="mx-auto max-w-3xl">
        <Card>
          <CardHeader>
            <CardTitle>اختر رحلة أولًا</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/vision-making">
                العودة إلى صناعة الرؤية
                <ArrowRight />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  if (!journey)
    return (
      <main dir="rtl" className="mx-auto max-w-3xl">
        <p className="text-muted-foreground">
          جارٍ فتح الرحلة أو أنها غير متاحة.
        </p>
      </main>
    );
  return (
    <main dir="rtl" className="mx-auto max-w-6xl space-y-6 pb-20">
      <header className="space-y-2">
        <div className="flex flex-wrap justify-between gap-2">
          <Button asChild size="sm" variant="ghost">
            <Link href="/vision-making">
              <ArrowRight />
              صناعة الرؤية
            </Link>
          </Button>
          <Button asChild size="sm" variant="ghost">
            <Link href={`/vision-making/explore?journey=${journey.id}`}>
              استكشاف المستقبل
            </Link>
          </Button>
        </div>
        <h1 className="text-3xl font-bold">الاختيارات الكبرى</h1>
        <p className="text-muted-foreground">
          ليس كل ما أريده يجب أن أسعى إليه الآن.
        </p>
        <p className="text-sm text-muted-foreground">
          {journey.title} {saveState && `· ${saveState}`}
        </p>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </header>
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-5">
          <span className="text-sm font-medium">سياق الموسم</span>
          <Select
            value={selectedSeasonId ?? activeSeason?.id ?? "draft"}
            onValueChange={(value) =>
              setSelectedSeasonId(value === "draft" ? null : value)
            }
          >
            <SelectTrigger className="w-full sm:w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">مسودة غير مرتبطة بموسم</SelectItem>
              {seasons.map((season) => (
                <SelectItem key={season.id} value={season.id}>
                  {season.title}
                  {season.status === "ACTIVE" ? " — نشط" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => setActive(section.id)}
              className={`rounded-xl border p-4 text-right ${active === section.id ? "border-primary bg-primary/5" : "hover:bg-muted/60"}`}
            >
              <Icon className="mb-2 size-5 text-primary" />
              <p className="font-semibold">{section.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {section.description}
              </p>
              <p className="mt-2 text-xs text-primary">
                {progress[section.id]
                  ? `${progress[section.id]} محفوظ`
                  : "لم يبدأ بعد"}
              </p>
            </button>
          );
        })}
      </section>
      <div>
        {heading && (
          <p className="mb-3 text-sm font-medium text-muted-foreground">
            {heading.title}
          </p>
        )}
        <div className={active === "values" ? "block" : "hidden"}>
          <ValuesSection
            tenantId={uid}
            journeyId={journey.id}
            onSaveState={setSaveState}
          />
        </div>
        <div className={active === "seasons" ? "block" : "hidden"}>
          <SeasonsSection
            tenantId={uid}
            journeyId={journey.id}
            activeSeason={activeSeason}
            onSaveState={setSaveState}
          />
        </div>
        <div className={active === "priorities" ? "block" : "hidden"}>
          <PrioritiesSection
            tenantId={uid}
            journeyId={journey.id}
            aspects={aspects}
            activeSeason={activeSeason}
            selectedSeasonId={selectedSeasonId}
            onSaveState={setSaveState}
          />
        </div>
        <div className={active === "dreams" ? "block" : "hidden"}>
          <DreamEvaluationSection
            tenantId={uid}
            journeyId={journey.id}
            activeSeason={activeSeason}
            selectedSeasonId={selectedSeasonId}
            onSaveState={setSaveState}
          />
        </div>
        <div className={active === "boundaries" ? "block" : "hidden"}>
          <BoundariesSection
            tenantId={uid}
            journeyId={journey.id}
            aspects={aspects}
            values={values}
            activeSeason={activeSeason}
            selectedSeasonId={selectedSeasonId}
            onSaveState={setSaveState}
          />
        </div>
        <div className={active === "notNow" ? "block" : "hidden"}>
          <NotNowSection
            tenantId={uid}
            journeyId={journey.id}
            aspects={aspects}
            activeSeason={activeSeason}
            selectedSeasonId={selectedSeasonId}
          />
        </div>
        <div className={active === "summary" ? "block" : "hidden"}>
          <ChoicesSummary
            tenantId={uid}
            journeyId={journey.id}
            values={values}
            aspects={aspects}
            activeSeason={chosenSeason}
            selectedSeasonId={selectedSeasonId}
            onSaveState={setSaveState}
          />
        </div>
      </div>
    </main>
  );
}
