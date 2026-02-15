export type CourseLevel = "Regular" | "Honors" | "AP" | "IB" | "Dual";
export type Tier = "safety" | "target" | "reach";

export interface StudentProfileInput {
  firstName: string;
  lastName: string;
  demographics: string;
  grade: number;
  graduationYear: number;
  strengths: Record<string, number>;
  timeBudgetHoursPerWeek: number;
  stressTolerance: number;
  intendedMajors: string[];
}

export interface CourseEntry {
  id: string;
  year: 9 | 10 | 11 | 12;
  courseName: string;
  level: CourseLevel;
  credits: number;
  expectedGrade: "A" | "B" | "C" | "D";
}

export interface AcademicPlanData {
  schoolRule: {
    honorsWeight: number;
    apWeight: number;
    ibWeight: number;
    dualWeight: number;
    regularWeight: number;
  };
  courses: CourseEntry[];
}

export interface ActivityEntry {
  id: string;
  name: string;
  category: string;
  hoursPerWeek: number;
  weeksPerYear: number;
  level: "school" | "regional" | "state" | "national" | "international";
  role: "member" | "leader" | "captain" | "founder";
  continuityYears: number;
  achievements: string;
}

export interface TestingData {
  psatScore?: number;
  satScore?: number;
  actScore?: number;
  plannedDate?: string;
  prepHoursPerWeek: number;
}

export interface TargetSchool {
  id: string;
  name: string;
  tier: Tier;
  acceptanceRate?: number;
  gpaLow?: number;
  gpaHigh?: number;
  satLow?: number;
  satHigh?: number;
  weightPreset?: number;
}

export interface ScenarioData {
  id: string;
  name: string;
  tags: string[];
  adjustments?: {
    advancedCourseDelta?: number;
    activityHoursDelta?: number;
    satDelta?: number;
    prepHoursDelta?: number;
  };
  planOverrides?: CourseEntry[];
  activityOverrides?: ActivityEntry[];
  testingOverrides?: Partial<TestingData>;
}

export interface DriverImpact {
  label: string;
  impact: number;
}

export interface RecommendedAction {
  action: string;
  lift: number;
  effort: "Low" | "Medium" | "High";
}

export interface SimulationResult {
  targetSchoolId: string;
  targetSchoolName: string;
  scenarioId: string;
  scenarioName: string;
  score: number;
  uncertaintyLow: number;
  uncertaintyHigh: number;
  topDrivers: DriverImpact[];
  recommendations: RecommendedAction[];
}
