"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/client-api";
import { COURSE_LEVELS, STRENGTH_KEYS } from "@/lib/constants";
import { defaultPlan, defaultScenarios, defaultTesting } from "@/lib/defaults";
import { computeActivitySignal, computeGpa } from "@/lib/metrics";
import { useDebouncedEffect } from "@/lib/use-debounced-effect";
import {
  AcademicPlanData,
  ActivityEntry,
  CourseEntry,
  ScenarioData,
  SimulationResult,
  StudentProfileInput,
  TargetSchool,
  TestingData
} from "@/types/academic";

const CORE_COURSE_PRESETS: Record<9 | 10 | 11 | 12, Array<Omit<CourseEntry, "id" | "year">>> = {
  9: [
    { courseName: "English 9", level: "Regular", credits: 1, expectedGrade: "A" },
    { courseName: "Algebra I", level: "Regular", credits: 1, expectedGrade: "A" },
    { courseName: "Biology", level: "Regular", credits: 1, expectedGrade: "A" },
    { courseName: "World History", level: "Regular", credits: 1, expectedGrade: "A" },
    { courseName: "World Language I", level: "Regular", credits: 1, expectedGrade: "A" }
  ],
  10: [
    { courseName: "English 10", level: "Regular", credits: 1, expectedGrade: "A" },
    { courseName: "Geometry", level: "Regular", credits: 1, expectedGrade: "A" },
    { courseName: "Chemistry", level: "Regular", credits: 1, expectedGrade: "A" },
    { courseName: "US History", level: "Regular", credits: 1, expectedGrade: "A" },
    { courseName: "World Language II", level: "Regular", credits: 1, expectedGrade: "A" }
  ],
  11: [
    { courseName: "English 11", level: "Honors", credits: 1, expectedGrade: "A" },
    { courseName: "Algebra II / Precalculus", level: "Honors", credits: 1, expectedGrade: "A" },
    { courseName: "Physics", level: "Honors", credits: 1, expectedGrade: "A" },
    { courseName: "AP US History", level: "AP", credits: 1, expectedGrade: "A" },
    { courseName: "Elective", level: "Regular", credits: 1, expectedGrade: "A" }
  ],
  12: [
    { courseName: "AP/IB English", level: "AP", credits: 1, expectedGrade: "A" },
    { courseName: "AP Calculus / Statistics", level: "AP", credits: 1, expectedGrade: "A" },
    { courseName: "AP/IB Science", level: "AP", credits: 1, expectedGrade: "A" },
    { courseName: "AP Government / Econ", level: "AP", credits: 1, expectedGrade: "A" },
    { courseName: "Capstone Elective", level: "Honors", credits: 1, expectedGrade: "A" }
  ]
};

const ACTIVITY_STARTERS: Array<Omit<ActivityEntry, "id">> = [
  {
    name: "Robotics Club",
    category: "STEM",
    hoursPerWeek: 4,
    weeksPerYear: 30,
    level: "regional",
    role: "member",
    continuityYears: 2,
    achievements: ""
  },
  {
    name: "Debate Team",
    category: "Communication",
    hoursPerWeek: 4,
    weeksPerYear: 28,
    level: "state",
    role: "leader",
    continuityYears: 2,
    achievements: ""
  },
  {
    name: "Community Volunteering",
    category: "Service",
    hoursPerWeek: 3,
    weeksPerYear: 32,
    level: "school",
    role: "member",
    continuityYears: 3,
    achievements: ""
  },
  {
    name: "Varsity Sport",
    category: "Athletics",
    hoursPerWeek: 7,
    weeksPerYear: 18,
    level: "state",
    role: "captain",
    continuityYears: 3,
    achievements: ""
  }
];

const UNIVERSITY_STARTERS: TargetSchool[] = [
  { id: "ucla", name: "UCLA", tier: "reach", acceptanceRate: 9, gpaLow: 4.1, gpaHigh: 4.4, satLow: 1430, satHigh: 1540, weightPreset: 98 },
  { id: "ucsd", name: "UC San Diego", tier: "target", acceptanceRate: 24, gpaLow: 3.9, gpaHigh: 4.2, satLow: 1360, satHigh: 1490, weightPreset: 88 },
  { id: "utd", name: "UT Dallas", tier: "safety", acceptanceRate: 65, gpaLow: 3.4, gpaHigh: 3.9, satLow: 1210, satHigh: 1410, weightPreset: 74 },
  { id: "purdue", name: "Purdue", tier: "target", acceptanceRate: 50, gpaLow: 3.6, gpaHigh: 4.0, satLow: 1240, satHigh: 1460, weightPreset: 84 },
  { id: "cmu", name: "Carnegie Mellon", tier: "reach", acceptanceRate: 11, gpaLow: 4.0, gpaHigh: 4.4, satLow: 1490, satHigh: 1560, weightPreset: 99 }
];

const SCENARIO_TEMPLATES = [
  {
    key: "baseline",
    label: "Baseline",
    description: "Current sustainable plan",
    tags: ["current profile", "steady progress"],
    adjustments: { advancedCourseDelta: 0, activityHoursDelta: 0, satDelta: 0, prepHoursDelta: 0 }
  },
  {
    key: "stretch",
    label: "Stretch",
    description: "Higher rigor and test push",
    tags: ["max rigor", "ambitious testing"],
    adjustments: { advancedCourseDelta: 2, activityHoursDelta: 1, satDelta: 60, prepHoursDelta: 2 }
  },
  {
    key: "balanced",
    label: "Balanced",
    description: "Practical rigor with consistency",
    tags: ["consistent rigor", "well-rounded impact"],
    adjustments: { advancedCourseDelta: 1, activityHoursDelta: 0, satDelta: 25, prepHoursDelta: 1 }
  },
  {
    key: "wellness",
    label: "Wellness",
    description: "Lower stress, sustainable load",
    tags: ["sustainable load", "depth over breadth"],
    adjustments: { advancedCourseDelta: 0, activityHoursDelta: -1, satDelta: 10, prepHoursDelta: 0 }
  },
  {
    key: "leadership",
    label: "Leadership",
    description: "EC depth and leadership story",
    tags: ["leadership impact", "community contribution"],
    adjustments: { advancedCourseDelta: 1, activityHoursDelta: 2, satDelta: 20, prepHoursDelta: 1 }
  }
] as const;

interface StudentResponse {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    demographics: string | null;
    grade: number;
    graduationYear: number;
    strengths: Record<string, number>;
    timeBudgetHoursPerWeek: number;
    stressTolerance: number;
    intendedMajors: string[];
    activities: Array<{
      id: string;
      name: string;
      category: string;
      hoursPerWeek: number;
      weeksPerYear: number;
      level: ActivityEntry["level"];
      role: ActivityEntry["role"];
      continuityYears: number;
      achievements: string | null;
    }>;
    testing: {
      psatScore: number | null;
      satScore: number | null;
      actScore: number | null;
      plannedDate: string | null;
      prepHoursPerWeek: number;
    } | null;
    targets: Array<{
      id: string;
      name: string;
      tier: TargetSchool["tier"];
      acceptanceRate: number | null;
      gpaLow: number | null;
      gpaHigh: number | null;
      satLow: number | null;
      satHigh: number | null;
      weightPreset: number | null;
    }>;
    plans: Array<{ id: string; version: number; data: AcademicPlanData }>;
    scenarios: Array<{ id: string; version: number; data: ScenarioData }>;
  };
}

function generateId() {
  return typeof crypto !== "undefined" ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

function majorStringToList(input: string) {
  return input
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseOptionalNumber(input: string) {
  if (!input.trim()) {
    return undefined;
  }
  const parsed = Number(input);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function StudentWorkspace({ studentId }: { studentId: string }) {
  const [loading, setLoading] = useState(true);
  const [lastSaved, setLastSaved] = useState<string>("");
  const [profile, setProfile] = useState<StudentProfileInput | null>(null);
  const [plan, setPlan] = useState<AcademicPlanData>(defaultPlan());
  const [activities, setActivities] = useState<ActivityEntry[]>([]);
  const [testing, setTesting] = useState<TestingData>(defaultTesting());
  const [targets, setTargets] = useState<TargetSchool[]>([]);
  const [scenarios, setScenarios] = useState<ScenarioData[]>(defaultScenarios());
  const [simResults, setSimResults] = useState<SimulationResult[]>([]);
  const [simRuntime, setSimRuntime] = useState<number>(0);
  const [simulating, setSimulating] = useState(false);
  const [exportError, setExportError] = useState<string>("");
  const [showActivityDetails, setShowActivityDetails] = useState<Record<string, boolean>>({});
  const [showTargetDetails, setShowTargetDetails] = useState<Record<string, boolean>>({});

  async function loadStudent() {
    setLoading(true);
    try {
      const data = await api<StudentResponse>(`/api/students/${studentId}`);
      const student = data.student;

      setProfile({
        firstName: student.firstName,
        lastName: student.lastName,
        demographics: student.demographics ?? "",
        grade: student.grade,
        graduationYear: student.graduationYear,
        strengths: student.strengths,
        timeBudgetHoursPerWeek: student.timeBudgetHoursPerWeek,
        stressTolerance: student.stressTolerance,
        intendedMajors: student.intendedMajors
      });

      setPlan(student.plans[0]?.data ?? defaultPlan());

      setActivities(
        student.activities.map((activity) => ({
          id: activity.id,
          name: activity.name,
          category: activity.category,
          hoursPerWeek: activity.hoursPerWeek,
          weeksPerYear: activity.weeksPerYear,
          level: activity.level,
          role: activity.role,
          continuityYears: activity.continuityYears,
          achievements: activity.achievements ?? ""
        }))
      );

      setTesting({
        psatScore: student.testing?.psatScore ?? undefined,
        satScore: student.testing?.satScore ?? undefined,
        actScore: student.testing?.actScore ?? undefined,
        plannedDate: student.testing?.plannedDate?.slice(0, 10),
        prepHoursPerWeek: student.testing?.prepHoursPerWeek ?? 3
      });

      setTargets(
        student.targets.map((target) => ({
          id: target.id,
          name: target.name,
          tier: target.tier,
          acceptanceRate: target.acceptanceRate ?? undefined,
          gpaLow: target.gpaLow ?? undefined,
          gpaHigh: target.gpaHigh ?? undefined,
          satLow: target.satLow ?? undefined,
          satHigh: target.satHigh ?? undefined,
          weightPreset: target.weightPreset ?? undefined
        }))
      );

      setScenarios(
        student.scenarios.length
          ? student.scenarios.map((item) => ({ ...item.data, id: item.data.id ?? item.id }))
          : defaultScenarios()
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadStudent();
  }, [studentId]);

  useDebouncedEffect(
    async () => {
      if (!profile) {
        return;
      }
      await api(`/api/students/${studentId}`, {
        method: "PATCH",
        body: JSON.stringify(profile)
      });
      setLastSaved(`Profile saved ${new Date().toLocaleTimeString()}`);
    },
    900,
    [profile]
  );

  useDebouncedEffect(
    async () => {
      if (!profile) {
        return;
      }
      await api(`/api/students/${studentId}/plan`, {
        method: "POST",
        body: JSON.stringify(plan)
      });
      setLastSaved(`Plan versioned ${new Date().toLocaleTimeString()}`);
    },
    1200,
    [plan]
  );

  useDebouncedEffect(
    async () => {
      if (!profile) {
        return;
      }
      await api(`/api/students/${studentId}/activities`, {
        method: "PUT",
        body: JSON.stringify(activities)
      });
      setLastSaved(`Activities saved ${new Date().toLocaleTimeString()}`);
    },
    1000,
    [activities]
  );

  useDebouncedEffect(
    async () => {
      if (!profile) {
        return;
      }
      await api(`/api/students/${studentId}/testing`, {
        method: "PUT",
        body: JSON.stringify(testing)
      });
      setLastSaved(`Testing saved ${new Date().toLocaleTimeString()}`);
    },
    1000,
    [testing]
  );

  useDebouncedEffect(
    async () => {
      if (!profile) {
        return;
      }
      await api(`/api/students/${studentId}/targets`, {
        method: "PUT",
        body: JSON.stringify(targets)
      });
      setLastSaved(`Targets saved ${new Date().toLocaleTimeString()}`);
    },
    1100,
    [targets]
  );

  useDebouncedEffect(
    async () => {
      if (!profile) {
        return;
      }
      await api(`/api/students/${studentId}/scenarios`, {
        method: "POST",
        body: JSON.stringify(scenarios)
      });
      setLastSaved(`Scenario version saved ${new Date().toLocaleTimeString()}`);
    },
    1800,
    [scenarios]
  );

  const gpaMetrics = useMemo(() => computeGpa(plan), [plan]);
  const activitySignal = useMemo(() => computeActivitySignal(activities), [activities]);

  async function runSimulation() {
    setSimulating(true);
    try {
      const result = await api<{ results: SimulationResult[]; runtimeMs: number }>("/api/simulate", {
        method: "POST",
        body: JSON.stringify({
          studentId,
          plan,
          activities,
          testing,
          targets,
          scenarios
        })
      });
      setSimResults(result.results);
      setSimRuntime(result.runtimeMs);
    } finally {
      setSimulating(false);
    }
  }

  async function exportPdf() {
    if (!profile || !simResults.length) {
      return;
    }

    setExportError("");
    try {
      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: `${profile.firstName} ${profile.lastName}`,
          summary: "Relative readiness scores are generated using a weighted, explainable rubric across GPA, rigor, extracurricular signal, testing, and narrative fit.",
          results: simResults
        })
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error ?? "Unable to export report");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `vectora-academic-optimizer-${profile.firstName}-${profile.lastName}.pdf`;
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "Unable to export report");
    }
  }

  function addCourse() {
    const course: CourseEntry = {
      id: generateId(),
      year: 9,
      courseName: "New Course",
      level: "Regular",
      credits: 1,
      expectedGrade: "A"
    };
    setPlan((prev) => ({ ...prev, courses: [...prev.courses, course] }));
  }

  function addCoreCoursesForYear(year: 9 | 10 | 11 | 12) {
    setPlan((prev) => {
      const existingNames = new Set(
        prev.courses.filter((course) => course.year === year).map((course) => course.courseName.toLowerCase().trim())
      );
      const additions = CORE_COURSE_PRESETS[year]
        .filter((preset) => !existingNames.has(preset.courseName.toLowerCase().trim()))
        .map((preset) => ({
          id: generateId(),
          year,
          ...preset
        }));
      return {
        ...prev,
        courses: [...prev.courses, ...additions]
      };
    });
  }

  function applyRigorUpgrade() {
    setPlan((prev) => {
      let upgraded = 0;
      return {
        ...prev,
        courses: prev.courses.map((course) => {
          if (upgraded >= 2 || course.level !== "Regular") {
            return course;
          }
          if (course.year < 10) {
            return course;
          }
          upgraded += 1;
          return { ...course, level: "Honors" };
        })
      };
    });
  }

  function addActivity() {
    setActivities((prev) => [
      ...prev,
      {
        id: generateId(),
        name: "New Activity",
        category: "Academic Club",
        hoursPerWeek: 3,
        weeksPerYear: 28,
        level: "school",
        role: "member",
        continuityYears: 1,
        achievements: ""
      }
    ]);
  }

  function addActivityStarter(starter: Omit<ActivityEntry, "id">) {
    setActivities((prev) => [...prev, { ...starter, id: generateId() }]);
  }

  function addTarget() {
    setTargets((prev) => [
      ...prev,
      {
        id: generateId(),
        name: "New University",
        tier: "target",
        acceptanceRate: 25,
        weightPreset: 85
      }
    ]);
  }

  function addUniversityStarter(template: TargetSchool) {
    setTargets((prev) => {
      if (prev.some((item) => item.name.toLowerCase().trim() === template.name.toLowerCase().trim())) {
        return prev;
      }
      return [...prev, { ...template, id: generateId() }];
    });
  }

  function addScenario() {
    setScenarios((prev) => [
      ...prev,
      {
        id: generateId(),
        name: `Scenario ${prev.length + 1}`,
        tags: ["narrative focus"],
        adjustments: { advancedCourseDelta: 1, satDelta: 20, prepHoursDelta: 1 }
      }
    ]);
  }

  function addScenarioFromTemplate(templateKey: (typeof SCENARIO_TEMPLATES)[number]["key"]) {
    const template = SCENARIO_TEMPLATES.find((item) => item.key === templateKey);
    if (!template) {
      return;
    }
    setScenarios((prev) => [
      ...prev,
      {
        id: generateId(),
        name: template.label,
        tags: [...template.tags],
        adjustments: { ...template.adjustments }
      }
    ]);
  }

  function applyTemplateToScenario(scenarioId: string, templateKey: (typeof SCENARIO_TEMPLATES)[number]["key"]) {
    const template = SCENARIO_TEMPLATES.find((item) => item.key === templateKey);
    if (!template) {
      return;
    }
    setScenarios((prev) =>
      prev.map((scenario) =>
        scenario.id === scenarioId
          ? {
              ...scenario,
              name: template.label,
              tags: [...template.tags],
              adjustments: { ...template.adjustments }
            }
          : scenario
      )
    );
  }

  function toggleScenarioPlanOverrides(scenarioId: string, enabled: boolean) {
    setScenarios((prev) =>
      prev.map((scenario) => {
        if (scenario.id !== scenarioId) {
          return scenario;
        }
        if (!enabled) {
          return { ...scenario, planOverrides: undefined };
        }
        return {
          ...scenario,
          planOverrides: plan.courses.map((course) => ({ ...course, id: generateId() }))
        };
      })
    );
  }

  function toggleScenarioActivityOverrides(scenarioId: string, enabled: boolean) {
    setScenarios((prev) =>
      prev.map((scenario) => {
        if (scenario.id !== scenarioId) {
          return scenario;
        }
        if (!enabled) {
          return { ...scenario, activityOverrides: undefined };
        }
        return {
          ...scenario,
          activityOverrides: activities.map((activity) => ({ ...activity, id: generateId() }))
        };
      })
    );
  }

  function toggleScenarioTestingOverrides(scenarioId: string, enabled: boolean) {
    setScenarios((prev) =>
      prev.map((scenario) => {
        if (scenario.id !== scenarioId) {
          return scenario;
        }
        return {
          ...scenario,
          testingOverrides: enabled
            ? {
                satScore: testing.satScore,
                actScore: testing.actScore,
                prepHoursPerWeek: testing.prepHoursPerWeek,
                plannedDate: testing.plannedDate
              }
            : undefined
        };
      })
    );
  }

  if (loading || !profile) {
    return (
      <main className="container py-12">
        <p className="text-sm text-muted-foreground">Loading workspace...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen py-8">
      <div className="container space-y-5">
        <div className="flex flex-col gap-3 rounded-xl border bg-white/85 p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href="/" className="mb-1 inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="mr-1 h-4 w-4" /> Back to students
            </Link>
            <h1 className="text-2xl font-semibold">{profile.firstName} {profile.lastName}</h1>
            <p className="text-sm text-muted-foreground">Grade {profile.grade} • Class of {profile.graduationYear} • {lastSaved || "Autosave enabled"}</p>
            {exportError ? <p className="text-sm text-destructive">{exportError}</p> : null}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={runSimulation} disabled={simulating || targets.length === 0}>
              <Sparkles className="mr-2 h-4 w-4" /> {simulating ? "Simulating..." : "Run Simulator"}
            </Button>
            <Button onClick={exportPdf} disabled={!simResults.length}>
              <Download className="mr-2 h-4 w-4" /> Export PDF
            </Button>
          </div>
        </div>

        <Tabs defaultValue="profile">
          <TabsList>
            <TabsTrigger value="profile">Student Profile</TabsTrigger>
            <TabsTrigger value="academics">Academics Planner</TabsTrigger>
            <TabsTrigger value="activities">Extracurriculars</TabsTrigger>
            <TabsTrigger value="testing">Testing</TabsTrigger>
            <TabsTrigger value="targets">Targets</TabsTrigger>
            <TabsTrigger value="simulator">Simulator</TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Student Profile</CardTitle>
                <CardDescription>Demographics, strengths, workload, and intention fields are autosaved.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                  <p className="font-medium">How to fill this section</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                    <li>Use demographics for context that may affect opportunities (optional but useful).</li>
                    <li>Strength sliders represent current ability, not goals.</li>
                    <li>Time budget and stress tolerance should reflect a sustainable weekly load.</li>
                    <li>Intended majors guide activity and course recommendations in simulation outputs.</li>
                  </ul>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <Label>First Name</Label>
                    <Input value={profile.firstName} onChange={(e) => setProfile((prev) => prev && { ...prev, firstName: e.target.value })} />
                  </div>
                  <div>
                    <Label>Last Name</Label>
                    <Input value={profile.lastName} onChange={(e) => setProfile((prev) => prev && { ...prev, lastName: e.target.value })} />
                  </div>
                  <div>
                    <Label>Current Grade</Label>
                    <Input
                      type="number"
                      min={6}
                      max={12}
                      value={profile.grade}
                      onChange={(e) => setProfile((prev) => prev && { ...prev, grade: Number(e.target.value || prev.grade) })}
                    />
                  </div>
                  <div>
                    <Label>Graduation Year</Label>
                    <Input
                      type="number"
                      min={2026}
                      max={2040}
                      value={profile.graduationYear}
                      onChange={(e) => setProfile((prev) => prev && { ...prev, graduationYear: Number(e.target.value || prev.graduationYear) })}
                    />
                  </div>
                </div>

                <div>
                  <Label>Demographics and context</Label>
                  <Textarea
                    value={profile.demographics}
                    onChange={(e) => setProfile((prev) => prev && { ...prev, demographics: e.target.value })}
                    placeholder="Optional notes (e.g., first-generation, language, context)..."
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-4">
                    <Label>Strengths (0-10)</Label>
                    {STRENGTH_KEYS.map((key) => (
                      <div key={key}>
                        <div className="mb-1 flex justify-between text-sm">
                          <span>{key}</span>
                          <span>{profile.strengths[key] ?? 5}</span>
                        </div>
                        <Slider
                          value={[profile.strengths[key] ?? 5]}
                          min={0}
                          max={10}
                          step={1}
                          onValueChange={([value]) =>
                            setProfile((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    strengths: { ...prev.strengths, [key]: value }
                                  }
                                : prev
                            )
                          }
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label>Time Budget (hours/week)</Label>
                      <Input
                        type="number"
                        min={1}
                        max={80}
                        value={profile.timeBudgetHoursPerWeek}
                        onChange={(e) =>
                          setProfile((prev) => prev && { ...prev, timeBudgetHoursPerWeek: Number(e.target.value || prev.timeBudgetHoursPerWeek) })
                        }
                      />
                    </div>
                    <div>
                      <Label>Stress Tolerance (0-10)</Label>
                      <div className="mb-1 text-sm text-muted-foreground">{profile.stressTolerance}</div>
                      <Slider
                        value={[profile.stressTolerance]}
                        min={0}
                        max={10}
                        step={1}
                        onValueChange={([value]) => setProfile((prev) => prev && { ...prev, stressTolerance: value })}
                      />
                    </div>
                    <div>
                      <Label>Intended Majors (comma-separated)</Label>
                      <Input
                        value={profile.intendedMajors.join(", ")}
                        onChange={(e) => setProfile((prev) => prev && { ...prev, intendedMajors: majorStringToList(e.target.value) })}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="academics">
            <div className="grid gap-4 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Yearly Course Plan (9-12)</CardTitle>
                      <CardDescription>Start with guided presets, then fine-tune individual courses. Each update creates a new version.</CardDescription>
                    </div>
                    <Button variant="outline" onClick={addCourse}><Plus className="mr-2 h-4 w-4" />Add Course</Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                    <p className="font-medium">How to fill this section</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                      <li>Add courses by grade (9-12), then set level and expected grade.</li>
                      <li>Level meaning: Regular (base), Honors/AP/IB/Dual (higher rigor and weighted GPA impact).</li>
                      <li>Expected grade should be realistic; simulator uses this for GPA and readiness scoring.</li>
                    </ul>
                  </div>
                  <div className="rounded-lg border bg-muted/40 p-3">
                    <p className="mb-2 text-sm font-medium">Guided Quick Start</p>
                    <div className="mb-2 flex flex-wrap gap-2">
                      {[9, 10, 11, 12].map((year) => (
                        <Button key={year} size="sm" variant="outline" onClick={() => addCoreCoursesForYear(year as 9 | 10 | 11 | 12)}>
                          Add Grade {year} Core Set
                        </Button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={applyRigorUpgrade}>
                        Upgrade 2 Courses to Honors
                      </Button>
                    </div>
                  </div>

                  {plan.courses.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No courses yet. Use a core set button above to auto-fill by grade.</p>
                  ) : (
                    plan.courses.map((course) => (
                      <div key={course.id} className="grid gap-2 rounded-lg border p-3 md:grid-cols-[90px,1fr,140px,90px,110px,36px]">
                        <Input
                          type="number"
                          min={9}
                          max={12}
                          value={course.year}
                          onChange={(e) =>
                            setPlan((prev) => ({
                              ...prev,
                              courses: prev.courses.map((item) =>
                                item.id === course.id ? { ...item, year: Number(e.target.value || item.year) as CourseEntry["year"] } : item
                              )
                            }))
                          }
                        />
                        <Input
                          list="course-suggestions"
                          placeholder="Course"
                          value={course.courseName}
                          onChange={(e) =>
                            setPlan((prev) => ({
                              ...prev,
                              courses: prev.courses.map((item) => (item.id === course.id ? { ...item, courseName: e.target.value } : item))
                            }))
                          }
                        />
                        <Select
                          value={course.level}
                          onValueChange={(value) =>
                            setPlan((prev) => ({
                              ...prev,
                              courses: prev.courses.map((item) =>
                                item.id === course.id ? { ...item, level: value as CourseEntry["level"] } : item
                              )
                            }))
                          }
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {COURSE_LEVELS.map((level) => (
                              <SelectItem key={level} value={level}>{level}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          step={0.5}
                          min={0.5}
                          max={2}
                          value={course.credits}
                          onChange={(e) =>
                            setPlan((prev) => ({
                              ...prev,
                              courses: prev.courses.map((item) =>
                                item.id === course.id ? { ...item, credits: Number(e.target.value || item.credits) } : item
                              )
                            }))
                          }
                        />
                        <Select
                          value={course.expectedGrade}
                          onValueChange={(value) =>
                            setPlan((prev) => ({
                              ...prev,
                              courses: prev.courses.map((item) =>
                                item.id === course.id ? { ...item, expectedGrade: value as CourseEntry["expectedGrade"] } : item
                              )
                            }))
                          }
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["A", "B", "C", "D"].map((grade) => (
                              <SelectItem key={grade} value={grade}>{grade}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPlan((prev) => ({ ...prev, courses: prev.courses.filter((item) => item.id !== course.id) }))}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))
                  )}
                  <datalist id="course-suggestions">
                    {[
                      "English 9",
                      "English 10",
                      "English 11",
                      "AP English Literature",
                      "Algebra I",
                      "Geometry",
                      "Algebra II",
                      "Precalculus",
                      "AP Calculus AB",
                      "Biology",
                      "Chemistry",
                      "Physics",
                      "AP Biology",
                      "World History",
                      "US History",
                      "AP US History",
                      "Government",
                      "Economics",
                      "World Language I",
                      "World Language II"
                    ].map((course) => (
                      <option key={course} value={course} />
                    ))}
                  </datalist>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Live Estimates</CardTitle>
                  <CardDescription>Configurable GPA rules + derived rigor index.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>Honors +</Label>
                      <Input
                        type="number"
                        step={0.1}
                        value={plan.schoolRule.honorsWeight}
                        onChange={(e) => setPlan((prev) => ({ ...prev, schoolRule: { ...prev.schoolRule, honorsWeight: Number(e.target.value || 0) } }))}
                      />
                    </div>
                    <div>
                      <Label>AP +</Label>
                      <Input
                        type="number"
                        step={0.1}
                        value={plan.schoolRule.apWeight}
                        onChange={(e) => setPlan((prev) => ({ ...prev, schoolRule: { ...prev.schoolRule, apWeight: Number(e.target.value || 0) } }))}
                      />
                    </div>
                    <div>
                      <Label>IB +</Label>
                      <Input
                        type="number"
                        step={0.1}
                        value={plan.schoolRule.ibWeight}
                        onChange={(e) => setPlan((prev) => ({ ...prev, schoolRule: { ...prev.schoolRule, ibWeight: Number(e.target.value || 0) } }))}
                      />
                    </div>
                    <div>
                      <Label>Dual +</Label>
                      <Input
                        type="number"
                        step={0.1}
                        value={plan.schoolRule.dualWeight}
                        onChange={(e) => setPlan((prev) => ({ ...prev, schoolRule: { ...prev.schoolRule, dualWeight: Number(e.target.value || 0) } }))}
                      />
                    </div>
                  </div>

                  <div className="space-y-2 rounded-lg bg-muted p-4 text-sm">
                    <p>Unweighted GPA: <span className="font-semibold">{gpaMetrics.unweighted.toFixed(2)}</span></p>
                    <p>Weighted GPA: <span className="font-semibold">{gpaMetrics.weighted.toFixed(2)}</span></p>
                    <p>Rigor Index: <span className="font-semibold">{gpaMetrics.rigorIndex}</span></p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="activities">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Extracurriculars</CardTitle>
                    <CardDescription>Signal strength updates live from time, leadership, level, continuity, and achievements.</CardDescription>
                  </div>
                  <Button variant="outline" onClick={addActivity}><Plus className="mr-2 h-4 w-4" />Add Activity</Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                  <p className="font-medium">How to fill this section</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                    <li>Enter real weekly time and season length to avoid inflated signal strength.</li>
                    <li>Set level based on recognition scope: school, regional, state, national, international.</li>
                    <li>Role and continuity years increase impact; achievements provide extra boost.</li>
                  </ul>
                </div>
                <div className="rounded-lg bg-muted p-3 text-sm">Signal Strength: <span className="font-semibold">{activitySignal}</span>/100</div>
                <div className="rounded-lg border bg-muted/40 p-3">
                  <p className="mb-2 text-sm font-medium">Activity Starters</p>
                  <div className="flex flex-wrap gap-2">
                    {ACTIVITY_STARTERS.map((starter) => (
                      <Button key={starter.name} size="sm" variant="outline" onClick={() => addActivityStarter(starter)}>
                        {starter.name}
                      </Button>
                    ))}
                  </div>
                </div>
                {activities.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No activities yet. Add a starter above, then customize.</p>
                ) : (
                  activities.map((activity) => (
                    <div key={activity.id} className="space-y-2 rounded-lg border p-3">
                      <div className="grid gap-2 md:grid-cols-5">
                        <Input
                          placeholder="Activity"
                          value={activity.name}
                          onChange={(e) =>
                            setActivities((prev) => prev.map((item) => (item.id === activity.id ? { ...item, name: e.target.value } : item)))
                          }
                        />
                        <Input
                          placeholder="Category"
                          value={activity.category}
                          onChange={(e) =>
                            setActivities((prev) => prev.map((item) => (item.id === activity.id ? { ...item, category: e.target.value } : item)))
                          }
                        />
                        <Input
                          type="number"
                          min={0}
                          max={40}
                          placeholder="Hours / week"
                          value={activity.hoursPerWeek}
                          onChange={(e) =>
                            setActivities((prev) =>
                              prev.map((item) => (item.id === activity.id ? { ...item, hoursPerWeek: Number(e.target.value || 0) } : item))
                            )
                          }
                        />
                        <Select
                          value={activity.level}
                          onValueChange={(value) =>
                            setActivities((prev) => prev.map((item) => (item.id === activity.id ? { ...item, level: value as ActivityEntry["level"] } : item)))
                          }
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["school", "regional", "state", "national", "international"].map((level) => (
                              <SelectItem key={level} value={level}>{level}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <div className="flex gap-2">
                          <Select
                            value={activity.role}
                            onValueChange={(value) =>
                              setActivities((prev) => prev.map((item) => (item.id === activity.id ? { ...item, role: value as ActivityEntry["role"] } : item)))
                            }
                          >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {["member", "leader", "captain", "founder"].map((role) => (
                                <SelectItem key={role} value={role}>{role}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            variant="ghost"
                            onClick={() => setActivities((prev) => prev.filter((item) => item.id !== activity.id))}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between rounded-md bg-muted/40 p-2 text-xs">
                        <span>Need more detail? Expand optional fields.</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setShowActivityDetails((prev) => ({
                              ...prev,
                              [activity.id]: !prev[activity.id]
                            }))
                          }
                        >
                          {showActivityDetails[activity.id] ? "Hide Details" : "Show Details"}
                        </Button>
                      </div>

                      {showActivityDetails[activity.id] ? (
                        <div className="grid gap-2 md:grid-cols-3">
                          <Input
                            type="number"
                            min={0}
                            max={52}
                            placeholder="Weeks / year"
                            value={activity.weeksPerYear}
                            onChange={(e) =>
                              setActivities((prev) =>
                                prev.map((item) => (item.id === activity.id ? { ...item, weeksPerYear: Number(e.target.value || 0) } : item))
                              )
                            }
                          />
                          <Input
                            type="number"
                            min={0}
                            max={6}
                            placeholder="Continuity years"
                            value={activity.continuityYears}
                            onChange={(e) =>
                              setActivities((prev) =>
                                prev.map((item) => (item.id === activity.id ? { ...item, continuityYears: Number(e.target.value || 0) } : item))
                              )
                            }
                          />
                          <Input
                            placeholder="Achievements"
                            value={activity.achievements}
                            onChange={(e) =>
                              setActivities((prev) =>
                                prev.map((item) => (item.id === activity.id ? { ...item, achievements: e.target.value } : item))
                              )
                            }
                          />
                        </div>
                      ) : null}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="testing">
            <Card>
              <CardHeader>
                <CardTitle>Testing Planner</CardTitle>
                <CardDescription>Track PSAT/SAT/ACT outcomes, planned dates, and prep cadence.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2 rounded-lg border bg-muted/40 p-3 text-sm">
                  <p className="font-medium">How to fill this section</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                    <li>Enter latest official scores if available; leave blank if not taken yet.</li>
                    <li>Planned date helps timing decisions in scenarios.</li>
                    <li>Prep hours/week reflects consistency and contributes to the discipline component.</li>
                  </ul>
                </div>
                <div>
                  <Label>PSAT</Label>
                  <Input
                    type="number"
                    min={320}
                    max={1520}
                    value={testing.psatScore ?? ""}
                    onChange={(e) => setTesting((prev) => ({ ...prev, psatScore: parseOptionalNumber(e.target.value) }))}
                  />
                </div>
                <div>
                  <Label>SAT</Label>
                  <Input
                    type="number"
                    min={400}
                    max={1600}
                    value={testing.satScore ?? ""}
                    onChange={(e) => setTesting((prev) => ({ ...prev, satScore: parseOptionalNumber(e.target.value) }))}
                  />
                </div>
                <div>
                  <Label>ACT</Label>
                  <Input
                    type="number"
                    min={1}
                    max={36}
                    value={testing.actScore ?? ""}
                    onChange={(e) => setTesting((prev) => ({ ...prev, actScore: parseOptionalNumber(e.target.value) }))}
                  />
                </div>
                <div>
                  <Label>Planned Test Date</Label>
                  <Input
                    type="date"
                    value={testing.plannedDate ?? ""}
                    onChange={(e) => setTesting((prev) => ({ ...prev, plannedDate: e.target.value }))}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>Prep Hours / Week</Label>
                  <Input
                    type="number"
                    min={0}
                    max={30}
                    value={testing.prepHoursPerWeek}
                    onChange={(e) => setTesting((prev) => ({ ...prev, prepHoursPerWeek: Number(e.target.value || 0) }))}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="targets">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>University Targets</CardTitle>
                    <CardDescription>Define tiers and optional admissions ranges for relative fit.</CardDescription>
                  </div>
                  <Button variant="outline" onClick={addTarget}><Plus className="mr-2 h-4 w-4" />Add School</Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                  <p className="font-medium">How to fill this section</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                    <li>Required for each school: University name, tier, and weight preset.</li>
                    <li>Optional details: acceptance rate and GPA/SAT ranges for tighter fit scoring.</li>
                    <li>Weight preset controls how much importance this target receives in ranking.</li>
                  </ul>
                </div>
                <div className="rounded-lg border bg-accent/40 p-3 text-sm">
                  <p className="font-medium">Tier guide: Safety vs Target vs Reach</p>
                  <div className="mt-1 space-y-1 text-xs text-muted-foreground">
                    <p><span className="font-medium text-foreground">Safety:</span> Admission is likely based on current profile.</p>
                    <p><span className="font-medium text-foreground">Target:</span> Admission is plausible and competitive.</p>
                    <p><span className="font-medium text-foreground">Reach:</span> Admission is difficult or highly selective.</p>
                  </div>
                </div>
                <div className="rounded-lg border bg-muted/40 p-3">
                  <p className="mb-2 text-sm font-medium">Suggested Universities</p>
                  <div className="flex flex-wrap gap-2">
                    {UNIVERSITY_STARTERS.map((starter) => (
                      <Button key={starter.name} size="sm" variant="outline" onClick={() => addUniversityStarter(starter)}>
                        Add {starter.name}
                      </Button>
                    ))}
                  </div>
                </div>
                {targets.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No targets added yet. Add suggestions above or create one manually.</p>
                ) : (
                  targets.map((target) => (
                    <div key={target.id} className="space-y-2 rounded-lg border p-3">
                      <div className="grid gap-2 md:grid-cols-[1fr,180px,120px,36px]">
                        <Input
                          placeholder="University"
                          value={target.name}
                          onChange={(e) => setTargets((prev) => prev.map((item) => (item.id === target.id ? { ...item, name: e.target.value } : item)))}
                        />
                        <Select
                          value={target.tier}
                          onValueChange={(value) =>
                            setTargets((prev) => prev.map((item) => (item.id === target.id ? { ...item, tier: value as TargetSchool["tier"] } : item)))
                          }
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["safety", "target", "reach"].map((tier) => (
                              <SelectItem key={tier} value={tier}>{tier}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          min={20}
                          max={100}
                          placeholder="Weight"
                          value={target.weightPreset ?? ""}
                          onChange={(e) =>
                            setTargets((prev) =>
                              prev.map((item) =>
                                item.id === target.id ? { ...item, weightPreset: parseOptionalNumber(e.target.value) } : item
                              )
                            )
                          }
                        />
                        <Button variant="ghost" onClick={() => setTargets((prev) => prev.filter((item) => item.id !== target.id))}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="flex items-center justify-between rounded-md bg-muted/40 p-2 text-xs">
                        <span>Optional admissions ranges and acceptance stats</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setShowTargetDetails((prev) => ({
                              ...prev,
                              [target.id]: !prev[target.id]
                            }))
                          }
                        >
                          {showTargetDetails[target.id] ? "Hide Details" : "Show Details"}
                        </Button>
                      </div>

                      {showTargetDetails[target.id] ? (
                        <div className="grid gap-2 md:grid-cols-5">
                          <Input
                            type="number"
                            min={1}
                            max={100}
                            placeholder="Acceptance %"
                            value={target.acceptanceRate ?? ""}
                            onChange={(e) =>
                              setTargets((prev) =>
                                prev.map((item) =>
                                  item.id === target.id ? { ...item, acceptanceRate: parseOptionalNumber(e.target.value) } : item
                                )
                              )
                            }
                          />
                          <Input
                            type="number"
                            step={0.01}
                            min={0}
                            max={5}
                            placeholder="GPA Low"
                            value={target.gpaLow ?? ""}
                            onChange={(e) =>
                              setTargets((prev) =>
                                prev.map((item) => (item.id === target.id ? { ...item, gpaLow: parseOptionalNumber(e.target.value) } : item))
                              )
                            }
                          />
                          <Input
                            type="number"
                            step={0.01}
                            min={0}
                            max={5}
                            placeholder="GPA High"
                            value={target.gpaHigh ?? ""}
                            onChange={(e) =>
                              setTargets((prev) =>
                                prev.map((item) => (item.id === target.id ? { ...item, gpaHigh: parseOptionalNumber(e.target.value) } : item))
                              )
                            }
                          />
                          <Input
                            type="number"
                            min={400}
                            max={1600}
                            placeholder="SAT Low"
                            value={target.satLow ?? ""}
                            onChange={(e) =>
                              setTargets((prev) =>
                                prev.map((item) => (item.id === target.id ? { ...item, satLow: parseOptionalNumber(e.target.value) } : item))
                              )
                            }
                          />
                          <Input
                            type="number"
                            min={400}
                            max={1600}
                            placeholder="SAT High"
                            value={target.satHigh ?? ""}
                            onChange={(e) =>
                              setTargets((prev) =>
                                prev.map((item) => (item.id === target.id ? { ...item, satHigh: parseOptionalNumber(e.target.value) } : item))
                              )
                            }
                          />
                        </div>
                      ) : null}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="simulator">
            <div className="grid gap-4 xl:grid-cols-5">
              <Card className="xl:col-span-2">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Scenario Builder</CardTitle>
                      <CardDescription>Pick a template, tune 4 simple controls, and run simulation.</CardDescription>
                    </div>
                    <Button variant="outline" onClick={addScenario}><Plus className="mr-2 h-4 w-4" />Add</Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                    <p className="font-medium">How to fill this section</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                      <li>Start with 2-3 templates: Baseline, Stretch, and one realistic alternative.</li>
                      <li>Only tune sliders if needed. Positive values increase intensity.</li>
                      <li>Use advanced overrides only when this scenario needs a fully different plan.</li>
                    </ul>
                  </div>
                  <div className="rounded-lg border bg-accent/30 p-3">
                    <p className="mb-2 text-sm font-medium">Quick Scenario Templates</p>
                    <div className="flex flex-wrap gap-2">
                      {SCENARIO_TEMPLATES.map((template) => (
                        <Button key={template.key} size="sm" variant="outline" onClick={() => addScenarioFromTemplate(template.key)}>
                          {template.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                  {scenarios.map((scenario) => (
                    <div key={scenario.id} className="space-y-2 rounded-lg border p-3">
                      <div className="grid gap-2 md:grid-cols-[1fr,200px,36px]">
                        <Input
                          value={scenario.name}
                          onChange={(e) =>
                            setScenarios((prev) => prev.map((item) => (item.id === scenario.id ? { ...item, name: e.target.value } : item)))
                          }
                        />
                        <Select onValueChange={(value) => applyTemplateToScenario(scenario.id, value as (typeof SCENARIO_TEMPLATES)[number]["key"])}>
                          <SelectTrigger><SelectValue placeholder="Apply template" /></SelectTrigger>
                          <SelectContent>
                            {SCENARIO_TEMPLATES.map((template) => (
                              <SelectItem key={template.key} value={template.key}>
                                {template.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button variant="ghost" onClick={() => setScenarios((prev) => prev.filter((item) => item.id !== scenario.id))}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <Input
                        placeholder="Narrative tags (comma-separated)"
                        value={scenario.tags.join(", ")}
                        onChange={(e) =>
                          setScenarios((prev) =>
                            prev.map((item) => (item.id === scenario.id ? { ...item, tags: majorStringToList(e.target.value) } : item))
                          )
                        }
                      />
                      <div className="space-y-3 rounded-md border bg-muted/30 p-3">
                        <div>
                          <div className="mb-1 flex justify-between text-xs">
                            <span>Rigor Shift (advanced courses)</span>
                            <span>{scenario.adjustments?.advancedCourseDelta ?? 0}</span>
                          </div>
                          <Slider
                            min={-2}
                            max={4}
                            step={1}
                            value={[scenario.adjustments?.advancedCourseDelta ?? 0]}
                            onValueChange={([value]) =>
                              setScenarios((prev) =>
                                prev.map((item) =>
                                  item.id === scenario.id
                                    ? { ...item, adjustments: { ...item.adjustments, advancedCourseDelta: value } }
                                    : item
                                )
                              )
                            }
                          />
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-xs">
                            <span>Activity Load Shift (hours/week)</span>
                            <span>{scenario.adjustments?.activityHoursDelta ?? 0}</span>
                          </div>
                          <Slider
                            min={-10}
                            max={12}
                            step={1}
                            value={[scenario.adjustments?.activityHoursDelta ?? 0]}
                            onValueChange={([value]) =>
                              setScenarios((prev) =>
                                prev.map((item) =>
                                  item.id === scenario.id
                                    ? { ...item, adjustments: { ...item.adjustments, activityHoursDelta: value } }
                                    : item
                                )
                              )
                            }
                          />
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-xs">
                            <span>Test Score Shift (SAT points)</span>
                            <span>{scenario.adjustments?.satDelta ?? 0}</span>
                          </div>
                          <Slider
                            min={-200}
                            max={200}
                            step={10}
                            value={[scenario.adjustments?.satDelta ?? 0]}
                            onValueChange={([value]) =>
                              setScenarios((prev) =>
                                prev.map((item) =>
                                  item.id === scenario.id
                                    ? { ...item, adjustments: { ...item.adjustments, satDelta: value } }
                                    : item
                                )
                              )
                            }
                          />
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-xs">
                            <span>Prep Time Shift (hours/week)</span>
                            <span>{scenario.adjustments?.prepHoursDelta ?? 0}</span>
                          </div>
                          <Slider
                            min={-8}
                            max={10}
                            step={1}
                            value={[scenario.adjustments?.prepHoursDelta ?? 0]}
                            onValueChange={([value]) =>
                              setScenarios((prev) =>
                                prev.map((item) =>
                                  item.id === scenario.id
                                    ? { ...item, adjustments: { ...item.adjustments, prepHoursDelta: value } }
                                    : item
                                )
                              )
                            }
                          />
                        </div>
                      </div>

                      <details className="rounded-md border p-2">
                        <summary className="cursor-pointer text-sm font-medium">Advanced overrides (optional)</summary>
                        <div className="mt-2 space-y-2">
                      <div className="space-y-2 rounded-md border p-2">
                        <label className="flex items-center gap-2 text-sm font-medium">
                          <input
                            type="checkbox"
                            checked={Boolean(scenario.planOverrides)}
                            onChange={(e) => toggleScenarioPlanOverrides(scenario.id, e.target.checked)}
                          />
                          Override course plan for this scenario
                        </label>
                        {scenario.planOverrides ? (
                          <div className="space-y-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setScenarios((prev) =>
                                  prev.map((item) =>
                                    item.id === scenario.id
                                      ? {
                                          ...item,
                                          planOverrides: [
                                            ...(item.planOverrides ?? []),
                                            {
                                              id: generateId(),
                                              year: 11,
                                              courseName: "",
                                              level: "Regular",
                                              credits: 1,
                                              expectedGrade: "A"
                                            }
                                          ]
                                        }
                                      : item
                                  )
                                )
                              }
                            >
                              Add Override Course
                            </Button>
                            {(scenario.planOverrides ?? []).map((course) => (
                              <div key={course.id} className="grid gap-2 md:grid-cols-[70px,1fr,130px,90px,110px,34px]">
                                <Input
                                  type="number"
                                  min={9}
                                  max={12}
                                  value={course.year}
                                  onChange={(e) =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? {
                                              ...item,
                                              planOverrides: (item.planOverrides ?? []).map((it) =>
                                                it.id === course.id ? { ...it, year: Number(e.target.value || it.year) as CourseEntry["year"] } : it
                                              )
                                            }
                                          : item
                                      )
                                    )
                                  }
                                />
                                <Input
                                  placeholder="Course"
                                  value={course.courseName}
                                  onChange={(e) =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? {
                                              ...item,
                                              planOverrides: (item.planOverrides ?? []).map((it) =>
                                                it.id === course.id ? { ...it, courseName: e.target.value } : it
                                              )
                                            }
                                          : item
                                      )
                                    )
                                  }
                                />
                                <Select
                                  value={course.level}
                                  onValueChange={(value) =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? {
                                              ...item,
                                              planOverrides: (item.planOverrides ?? []).map((it) =>
                                                it.id === course.id ? { ...it, level: value as CourseEntry["level"] } : it
                                              )
                                            }
                                          : item
                                      )
                                    )
                                  }
                                >
                                  <SelectTrigger><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {COURSE_LEVELS.map((level) => (
                                      <SelectItem key={level} value={level}>{level}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <Input
                                  type="number"
                                  step={0.5}
                                  min={0.5}
                                  max={2}
                                  value={course.credits}
                                  onChange={(e) =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? {
                                              ...item,
                                              planOverrides: (item.planOverrides ?? []).map((it) =>
                                                it.id === course.id ? { ...it, credits: Number(e.target.value || it.credits) } : it
                                              )
                                            }
                                          : item
                                      )
                                    )
                                  }
                                />
                                <Select
                                  value={course.expectedGrade}
                                  onValueChange={(value) =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? {
                                              ...item,
                                              planOverrides: (item.planOverrides ?? []).map((it) =>
                                                it.id === course.id ? { ...it, expectedGrade: value as CourseEntry["expectedGrade"] } : it
                                              )
                                            }
                                          : item
                                      )
                                    )
                                  }
                                >
                                  <SelectTrigger><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {["A", "B", "C", "D"].map((grade) => (
                                      <SelectItem key={grade} value={grade}>{grade}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? { ...item, planOverrides: (item.planOverrides ?? []).filter((it) => it.id !== course.id) }
                                          : item
                                      )
                                    )
                                  }
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div className="space-y-2 rounded-md border p-2">
                        <label className="flex items-center gap-2 text-sm font-medium">
                          <input
                            type="checkbox"
                            checked={Boolean(scenario.activityOverrides)}
                            onChange={(e) => toggleScenarioActivityOverrides(scenario.id, e.target.checked)}
                          />
                          Override activities for this scenario
                        </label>
                        {scenario.activityOverrides ? (
                          <div className="space-y-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setScenarios((prev) =>
                                  prev.map((item) =>
                                    item.id === scenario.id
                                      ? {
                                          ...item,
                                          activityOverrides: [
                                            ...(item.activityOverrides ?? []),
                                            {
                                              id: generateId(),
                                              name: "",
                                              category: "",
                                              hoursPerWeek: 2,
                                              weeksPerYear: 20,
                                              level: "school",
                                              role: "member",
                                              continuityYears: 1,
                                              achievements: ""
                                            }
                                          ]
                                        }
                                      : item
                                  )
                                )
                              }
                            >
                              Add Override Activity
                            </Button>
                            {(scenario.activityOverrides ?? []).map((activity) => (
                              <div key={activity.id} className="grid gap-2 md:grid-cols-3">
                                <Input
                                  placeholder="Activity"
                                  value={activity.name}
                                  onChange={(e) =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? {
                                              ...item,
                                              activityOverrides: (item.activityOverrides ?? []).map((it) =>
                                                it.id === activity.id ? { ...it, name: e.target.value } : it
                                              )
                                            }
                                          : item
                                      )
                                    )
                                  }
                                />
                                <Input
                                  placeholder="Category"
                                  value={activity.category}
                                  onChange={(e) =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? {
                                              ...item,
                                              activityOverrides: (item.activityOverrides ?? []).map((it) =>
                                                it.id === activity.id ? { ...it, category: e.target.value } : it
                                              )
                                            }
                                          : item
                                      )
                                    )
                                  }
                                />
                                <div className="flex gap-2">
                                  <Input
                                    type="number"
                                    min={0}
                                    max={40}
                                    value={activity.hoursPerWeek}
                                    onChange={(e) =>
                                      setScenarios((prev) =>
                                        prev.map((item) =>
                                          item.id === scenario.id
                                            ? {
                                                ...item,
                                                activityOverrides: (item.activityOverrides ?? []).map((it) =>
                                                  it.id === activity.id ? { ...it, hoursPerWeek: Number(e.target.value || 0) } : it
                                                )
                                              }
                                            : item
                                        )
                                      )
                                    }
                                  />
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      setScenarios((prev) =>
                                        prev.map((item) =>
                                          item.id === scenario.id
                                            ? { ...item, activityOverrides: (item.activityOverrides ?? []).filter((it) => it.id !== activity.id) }
                                            : item
                                        )
                                      )
                                    }
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                                <Input
                                  type="number"
                                  min={0}
                                  max={52}
                                  placeholder="Weeks/year"
                                  value={activity.weeksPerYear}
                                  onChange={(e) =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? {
                                              ...item,
                                              activityOverrides: (item.activityOverrides ?? []).map((it) =>
                                                it.id === activity.id ? { ...it, weeksPerYear: Number(e.target.value || 0) } : it
                                              )
                                            }
                                          : item
                                      )
                                    )
                                  }
                                />
                                <Select
                                  value={activity.level}
                                  onValueChange={(value) =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? {
                                              ...item,
                                              activityOverrides: (item.activityOverrides ?? []).map((it) =>
                                                it.id === activity.id ? { ...it, level: value as ActivityEntry["level"] } : it
                                              )
                                            }
                                          : item
                                      )
                                    )
                                  }
                                >
                                  <SelectTrigger><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {["school", "regional", "state", "national", "international"].map((level) => (
                                      <SelectItem key={level} value={level}>{level}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <Select
                                  value={activity.role}
                                  onValueChange={(value) =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? {
                                              ...item,
                                              activityOverrides: (item.activityOverrides ?? []).map((it) =>
                                                it.id === activity.id ? { ...it, role: value as ActivityEntry["role"] } : it
                                              )
                                            }
                                          : item
                                      )
                                    )
                                  }
                                >
                                  <SelectTrigger><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {["member", "leader", "captain", "founder"].map((role) => (
                                      <SelectItem key={role} value={role}>{role}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <Input
                                  type="number"
                                  min={0}
                                  max={6}
                                  placeholder="Continuity yrs"
                                  value={activity.continuityYears}
                                  onChange={(e) =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? {
                                              ...item,
                                              activityOverrides: (item.activityOverrides ?? []).map((it) =>
                                                it.id === activity.id ? { ...it, continuityYears: Number(e.target.value || 0) } : it
                                              )
                                            }
                                          : item
                                      )
                                    )
                                  }
                                />
                                <Input
                                  className="md:col-span-3"
                                  placeholder="Achievements"
                                  value={activity.achievements}
                                  onChange={(e) =>
                                    setScenarios((prev) =>
                                      prev.map((item) =>
                                        item.id === scenario.id
                                          ? {
                                              ...item,
                                              activityOverrides: (item.activityOverrides ?? []).map((it) =>
                                                it.id === activity.id ? { ...it, achievements: e.target.value } : it
                                              )
                                            }
                                          : item
                                      )
                                    )
                                  }
                                />
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div className="space-y-2 rounded-md border p-2">
                        <label className="flex items-center gap-2 text-sm font-medium">
                          <input
                            type="checkbox"
                            checked={Boolean(scenario.testingOverrides)}
                            onChange={(e) => toggleScenarioTestingOverrides(scenario.id, e.target.checked)}
                          />
                          Override testing for this scenario
                        </label>
                        {scenario.testingOverrides ? (
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              type="number"
                              placeholder="SAT override"
                              value={scenario.testingOverrides.satScore ?? ""}
                              onChange={(e) =>
                                setScenarios((prev) =>
                                  prev.map((item) =>
                                    item.id === scenario.id
                                      ? {
                                          ...item,
                                          testingOverrides: {
                                            ...item.testingOverrides,
                                            satScore: parseOptionalNumber(e.target.value)
                                          }
                                        }
                                      : item
                                  )
                                )
                              }
                            />
                            <Input
                              type="number"
                              placeholder="ACT override"
                              value={scenario.testingOverrides.actScore ?? ""}
                              onChange={(e) =>
                                setScenarios((prev) =>
                                  prev.map((item) =>
                                    item.id === scenario.id
                                      ? {
                                          ...item,
                                          testingOverrides: {
                                            ...item.testingOverrides,
                                            actScore: parseOptionalNumber(e.target.value)
                                          }
                                        }
                                      : item
                                  )
                                )
                              }
                            />
                            <Input
                              type="number"
                              placeholder="Prep hrs override"
                              value={scenario.testingOverrides.prepHoursPerWeek ?? ""}
                              onChange={(e) =>
                                setScenarios((prev) =>
                                  prev.map((item) =>
                                    item.id === scenario.id
                                      ? {
                                          ...item,
                                          testingOverrides: {
                                            ...item.testingOverrides,
                                            prepHoursPerWeek: parseOptionalNumber(e.target.value)
                                          }
                                        }
                                      : item
                                  )
                                )
                              }
                            />
                            <Input
                              type="date"
                              value={scenario.testingOverrides.plannedDate ?? ""}
                              onChange={(e) =>
                                setScenarios((prev) =>
                                  prev.map((item) =>
                                    item.id === scenario.id
                                      ? {
                                          ...item,
                                          testingOverrides: {
                                            ...item.testingOverrides,
                                            plannedDate: e.target.value
                                          }
                                        }
                                      : item
                                  )
                                )
                              }
                            />
                          </div>
                        ) : null}
                      </div>
                        </div>
                      </details>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="xl:col-span-3">
                <CardHeader>
                  <CardTitle>Simulation Results</CardTitle>
                  <CardDescription>
                    Relative 0-100 scores with uncertainty bands, top drivers, and recommended actions. Runtime: {simRuntime}ms.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {simResults.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Run the simulator to compare outcomes across targets and scenarios.</p>
                  ) : (
                    simResults.map((result) => (
                      <div key={`${result.targetSchoolId}-${result.scenarioId}`} className="space-y-2 rounded-lg border p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-medium">{result.targetSchoolName} • {result.scenarioName}</p>
                            <p className="text-xs text-muted-foreground">Uncertainty: {result.uncertaintyLow} - {result.uncertaintyHigh}</p>
                          </div>
                          <Badge>{result.score}</Badge>
                        </div>
                        <div className="text-sm">
                          <p className="font-medium">Top Drivers</p>
                          {result.topDrivers.map((driver) => (
                            <p key={`${result.targetSchoolId}-${result.scenarioId}-${driver.label}`} className="text-muted-foreground">
                              {driver.label}: {driver.impact}
                            </p>
                          ))}
                        </div>
                        <div className="text-sm">
                          <p className="font-medium">Top Actions</p>
                          {result.recommendations.slice(0, 3).map((rec) => (
                            <p key={`${result.targetSchoolId}-${result.scenarioId}-${rec.action}`} className="text-muted-foreground">
                              {rec.action} | Lift +{rec.lift} | Effort {rec.effort}
                            </p>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}
