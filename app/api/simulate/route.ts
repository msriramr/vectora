import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { runSimulation } from "@/lib/simulation";
import { AcademicPlanData, ActivityEntry, ScenarioData, TargetSchool, TestingData } from "@/types/academic";
import { academicPlanSchema, scenarioSchema, simulateRequestSchema } from "@/lib/validation";

function normalizeScenario(item: unknown): ScenarioData {
  const source = item as Partial<ScenarioData> & {
    activityOverrides?: Array<Partial<ActivityEntry>>;
  };
  return {
    id: source.id ?? crypto.randomUUID(),
    name: source.name ?? "Scenario",
    tags: source.tags ?? [],
    adjustments: source.adjustments,
    planOverrides: source.planOverrides,
    testingOverrides: source.testingOverrides,
    activityOverrides: source.activityOverrides?.map((activity) => ({
      id: activity.id ?? crypto.randomUUID(),
      name: activity.name ?? "",
      category: activity.category ?? "",
      hoursPerWeek: activity.hoursPerWeek ?? 0,
      weeksPerYear: activity.weeksPerYear ?? 0,
      level: (activity.level as ActivityEntry["level"]) ?? "school",
      role: (activity.role as ActivityEntry["role"]) ?? "member",
      continuityYears: activity.continuityYears ?? 0,
      achievements: activity.achievements ?? ""
    }))
  };
}

export async function POST(request: NextRequest) {
  const payload = await request.json();
  const parsedRequest = simulateRequestSchema.safeParse(payload);

  if (!parsedRequest.success) {
    return NextResponse.json({ error: parsedRequest.error.flatten() }, { status: 400 });
  }
  const { studentId } = parsedRequest.data;

  const student = await db.student.findUnique({
    where: { id: studentId },
    include: {
      plans: { where: { isActive: true }, orderBy: { version: "desc" }, take: 1 },
      activities: true,
      testing: true,
      targets: true,
      scenarios: { where: { isActive: true }, orderBy: { name: "asc" } }
    }
  });

  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  const planFromDb = academicPlanSchema.safeParse(student.plans[0]?.data);
  const plan: AcademicPlanData =
    parsedRequest.data.plan ??
    (planFromDb.success
      ? planFromDb.data
      : {
          schoolRule: { honorsWeight: 0.5, apWeight: 1, ibWeight: 1, dualWeight: 0.75, regularWeight: 0 },
          courses: []
        });

  const activities: ActivityEntry[] = parsedRequest.data.activities
    ? parsedRequest.data.activities.map((item) => ({
        ...item,
        id: item.id ?? crypto.randomUUID(),
        achievements: item.achievements ?? ""
      }))
    : student.activities.map((item) => ({
        id: item.id,
        name: item.name,
        category: item.category,
        hoursPerWeek: item.hoursPerWeek,
        weeksPerYear: item.weeksPerYear,
        level: item.level as ActivityEntry["level"],
        role: item.role as ActivityEntry["role"],
        continuityYears: item.continuityYears,
        achievements: item.achievements ?? ""
      }));

  const testing: TestingData =
    parsedRequest.data.testing ??
    {
      psatScore: student.testing?.psatScore ?? undefined,
      satScore: student.testing?.satScore ?? undefined,
      actScore: student.testing?.actScore ?? undefined,
      plannedDate: student.testing?.plannedDate?.toISOString().slice(0, 10),
      prepHoursPerWeek: student.testing?.prepHoursPerWeek ?? 0
    };

  const targets: TargetSchool[] = parsedRequest.data.targets
    ? parsedRequest.data.targets.map((item) => ({
        ...item,
        id: item.id ?? crypto.randomUUID()
      }))
    : student.targets.map((item) => ({
        id: item.id,
        name: item.name,
        tier: item.tier as TargetSchool["tier"],
        acceptanceRate: item.acceptanceRate ?? undefined,
        gpaLow: item.gpaLow ?? undefined,
        gpaHigh: item.gpaHigh ?? undefined,
        satLow: item.satLow ?? undefined,
        satHigh: item.satHigh ?? undefined,
        weightPreset: item.weightPreset ?? undefined
      }));

  const dbScenarios = student.scenarios.map((item) => {
    const data = item.data as Record<string, unknown>;
    return {
      ...data,
      id: typeof data.id === "string" ? data.id : item.id,
      name: typeof data.name === "string" ? data.name : item.name
    };
  });
  const parsedDbScenarios = scenarioSchema.safeParse(dbScenarios);

  const scenarios: ScenarioData[] = parsedRequest.data.scenarios
    ? parsedRequest.data.scenarios.map((item) => normalizeScenario({ ...item, id: item.id ?? crypto.randomUUID() }))
    : parsedDbScenarios.success && parsedDbScenarios.data.length
      ? parsedDbScenarios.data.map((item) => normalizeScenario({ ...item, id: item.id ?? crypto.randomUUID() }))
      : [
          {
            id: "default",
            name: "Baseline",
            tags: ["current profile"]
          }
        ];

  const started = Date.now();
  const results = runSimulation({
    plan,
    activities,
    testing,
    targets,
    scenarios
  });

  return NextResponse.json({
    results,
    runtimeMs: Date.now() - started,
    assumptions: "Explainable weighted rubric with no ML"
  });
}
