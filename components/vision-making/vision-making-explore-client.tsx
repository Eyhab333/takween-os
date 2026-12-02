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
  Compass,
  Heart,
  Lightbulb,
  Map,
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
import { auth, db } from "@/lib/firebase";
import {
  journeyFromSnapshot,
  type VisionMakingJourney,
} from "@/lib/vision-making";
import { FutureDaysSection } from "@/components/vision-making/exploration/future-days-section";
import {
  AspectVisionsSection,
  GapsSection,
  type AspectInfo,
} from "@/components/vision-making/exploration/aspect-sections";
import {
  DreamsSection,
  IdentitySection,
} from "@/components/vision-making/exploration/identity-dreams-sections";

type SectionId = "future" | "aspects" | "identity" | "dreams" | "gaps";
const sections: {
  id: SectionId;
  title: string;
  description: string;
  icon: typeof Lightbulb;
}[] = [
  {
    id: "future",
    title: "يوم من حياتي المستقبلية",
    description: "صوّر يومًا عاديًا كما تريد أن تعيشه.",
    icon: Lightbulb,
  },
  {
    id: "aspects",
    title: "رؤيتي في كل جانب",
    description: "استكشف الصورة المرغوبة في جوانب حياتك الحالية.",
    icon: Compass,
  },
  {
    id: "identity",
    title: "الإنسان الذي أريد أن أكونه",
    description: "اكتشف الهوية والسلوكيات التي تريدها.",
    icon: Heart,
  },
  {
    id: "dreams",
    title: "بنك الأحلام",
    description: "التقط تطلعاتك قبل أن تتحول إلى اختيارات.",
    icon: Sparkles,
  },
  {
    id: "gaps",
    title: "اكتشاف الفجوة",
    description: "قارن الواقع الحالي بالمستقبل المرغوب.",
    icon: Map,
  },
];
function getReviewItems(value: unknown) {
  return value && typeof value === "object"
    ? (value as Record<string, Record<string, unknown>>)
    : {};
}
export function VisionMakingExploreClient() {
  const searchParams = useSearchParams();
  const journeyId = searchParams.get("journey");
  const [uid, setUid] = useState<string | null>(null);
  const [journey, setJourney] = useState<VisionMakingJourney | null>(null);
  const [aspectNodes, setAspectNodes] = useState<
    { id: string; title: string; description: string }[]
  >([]);
  const [reviewItems, setReviewItems] = useState<
    Record<string, Record<string, unknown>>
  >({});
  const [active, setActive] = useState<SectionId>("future");
  const [saveState, setSaveState] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<SectionId, string>>({
    future: "",
    aspects: "",
    identity: "",
    dreams: "",
    gaps: "",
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
    const nodeRef = collection(db, "tenants", uid, "nodes");




    const unNodes = onSnapshot(
      query(nodeRef, orderBy("orderKey", "asc")),
      (snap) =>
        setAspectNodes(
          snap.docs
            .map((item): { id: string } & Record<string, unknown> => ({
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
            })),
        ),
    );










    const unUser = onSnapshot(doc(db, "users", uid), (snap) =>
      setReviewItems(
        getReviewItems(
          snap.data()?.aspectsCurrentReview &&
            typeof snap.data()?.aspectsCurrentReview === "object"
            ? (snap.data()?.aspectsCurrentReview as Record<string, unknown>)
                .items
            : {},
        ),
      ),
    );
    return () => {
      unNodes();
      unUser();
    };
  }, [uid]);










  const aspects = useMemo<AspectInfo[]>(
    () =>
      aspectNodes.map((aspect) => ({
        ...aspect,
        score:
          typeof reviewItems[aspect.id]?.score === "number"
            ? (reviewItems[aspect.id].score as number)
            : null,
        note:
          typeof reviewItems[aspect.id]?.currentState === "string"
            ? (reviewItems[aspect.id].currentState as string)
            : typeof reviewItems[aspect.id]?.challenge === "string"
              ? (reviewItems[aspect.id].challenge as string)
              : "",
      })),
    [aspectNodes, reviewItems],
  );
  useEffect(() => {
    if (!uid || !journeyId) return;
    const count = (
      name: string,
      key: SectionId,
      extra?: (items: Record<string, unknown>[]) => string,
    ) =>
      onSnapshot(
        collection(db, "tenants", uid, "visionMakingJourneys", journeyId, name),
        (snap) => {
          const items = snap.docs
            .map((item) => item.data() as Record<string, unknown>)
            .filter((item) => item.archived !== true);
          setProgress((old) => ({
            ...old,
            [key]: extra ? extra(items) : `${items.length} محفوظ`,
          }));
        },
      );
    const unFuture = count(
      "futureDayScenarios",
      "future",
      (items) => `${items.length} تصور`,
    );
    const unAspect = count(
      "aspectExplorations",
      "aspects",
      (items) =>
        `${items.filter((item) => typeof item.summary === "string" && item.summary.trim()).length} خلاصة`,
    );
    const unIdentityStatements = count(
      "identityStatements",
      "identity",
      (items) => `${items.length} عبارة هوية`,
    );
    const unDreams = count(
      "dreams",
      "dreams",
      (items) => `${items.length} حلم`,
    );
    const unGaps = count(
      "gapAnalysis",
      "gaps",
      (items) => `${items.length} جانبًا`,
    );
    return () => {
      unFuture();
      unAspect();
      unIdentityStatements();
      unDreams();
      unGaps();
    };
  }, [uid, journeyId]);
  const heading = useMemo(
    () => sections.find((section) => section.id === active),
    [active],
  );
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
            <CardDescription>
              ابدأ رحلة جديدة أو افتح مسودة من لوحة صناعة الرؤية.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/vision-making">
                العودة إلى صناعة الرؤية <ArrowRight />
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
          جارٍ فتح الرحلة أو أنها لم تعد متاحة.
        </p>
      </main>
    );
  return (
    <main dir="rtl" className="mx-auto max-w-6xl space-y-6 pb-20">
      <header className="space-y-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/vision-making">
            <ArrowRight />
            العودة إلى صناعة الرؤية
          </Link>
        </Button>
        <h1 className="text-3xl font-bold">استكشاف الحياة التي أريدها</h1>
        <p className="text-muted-foreground">
          رحلة لاكتشاف مستقبلي قبل اختيار أهدافي.
        </p>
        <p className="text-sm text-muted-foreground">
          {journey.title} {saveState && `· ${saveState}`}
        </p>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </header>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => setActive(section.id)}
              className={`rounded-xl border p-4 text-right transition-colors ${active === section.id ? "border-primary bg-primary/5" : "hover:bg-muted/60"}`}
            >
              <Icon className="mb-3 size-5 text-primary" />
              <p className="font-semibold">{section.title}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {section.description}
              </p>
              <p className="mt-2 text-xs text-primary">
                {progress[section.id] || "لم يبدأ بعد"}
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
        <div className={active === "future" ? "block" : "hidden"}>
          <FutureDaysSection
            tenantId={uid}
            journeyId={journey.id}
            onSaveState={setSaveState}
          />
        </div>
        <div className={active === "aspects" ? "block" : "hidden"}>
          <AspectVisionsSection
            tenantId={uid}
            journeyId={journey.id}
            aspects={aspects}
            onSaveState={setSaveState}
          />
        </div>
        <div className={active === "identity" ? "block" : "hidden"}>
          <IdentitySection
            tenantId={uid}
            journeyId={journey.id}
            onSaveState={setSaveState}
          />
        </div>
        <div className={active === "dreams" ? "block" : "hidden"}>
          <DreamsSection
            tenantId={uid}
            journeyId={journey.id}
            aspects={aspects}
            onSaveState={setSaveState}
          />
        </div>
        <div className={active === "gaps" ? "block" : "hidden"}>
          <GapsSection
            tenantId={uid}
            journeyId={journey.id}
            aspects={aspects}
            onSaveState={setSaveState}
          />
        </div>
      </div>
    </main>
  );
}
