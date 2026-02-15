import { AcademicPlanData, ScenarioData, StudentProfileInput, TestingData } from "@/types/academic";
import { STRENGTH_KEYS } from "@/lib/constants";

export function defaultStudent(): StudentProfileInput {
  return {
    firstName: "",
    lastName: "",
    demographics: "",
    grade: 9,
    graduationYear: new Date().getFullYear() + 4,
    strengths: Object.fromEntries(STRENGTH_KEYS.map((key) => [key, 5])),
    timeBudgetHoursPerWeek: 15,
    stressTolerance: 5,
    intendedMajors: []
  };
}

export function defaultPlan(): AcademicPlanData {
  return {
    schoolRule: {
      honorsWeight: 0.5,
      apWeight: 1,
      ibWeight: 1,
      dualWeight: 0.75,
      regularWeight: 0
    },
    courses: []
  };
}

export function defaultTesting(): TestingData {
  return {
    prepHoursPerWeek: 3
  };
}

export function defaultScenarios(): ScenarioData[] {
  return [
    {
      id: crypto.randomUUID(),
      name: "Balanced",
      tags: ["cohesive narrative", "consistent rigor"],
      adjustments: { advancedCourseDelta: 1, prepHoursDelta: 1 }
    },
    {
      id: crypto.randomUUID(),
      name: "Stretch",
      tags: ["max rigor", "leadership impact"],
      adjustments: { advancedCourseDelta: 2, activityHoursDelta: 1, satDelta: 50, prepHoursDelta: 2 }
    },
    {
      id: crypto.randomUUID(),
      name: "Wellness",
      tags: ["sustainable load", "depth over breadth"],
      adjustments: { activityHoursDelta: -1, prepHoursDelta: 0 }
    }
  ];
}
