import {
  AcademicPlanData,
  ActivityEntry,
  RecommendedAction,
  ScenarioData,
  SimulationResult,
  TargetSchool,
  TestingData
} from "@/types/academic";
import { computeActivitySignal, computeGpa } from "@/lib/metrics";

interface SimInput {
  plan: AcademicPlanData;
  activities: ActivityEntry[];
  testing: TestingData;
  targets: TargetSchool[];
  scenarios: ScenarioData[];
}

function satTo100(sat?: number, act?: number) {
  if (sat) {
    return Math.min(100, Math.max(0, ((sat - 800) / 800) * 100));
  }
  if (act) {
    return Math.min(100, Math.max(0, ((act - 16) / 20) * 100));
  }
  return 0;
}

function acceptanceDifficulty(rate?: number) {
  if (rate === undefined || rate === null) {
    return 0.5;
  }
  return Math.min(0.95, Math.max(0.1, 1 - rate / 100));
}

function alignToRange(value: number | undefined, low?: number, high?: number, hardMax?: number) {
  if (value === undefined || value === null) {
    return 0;
  }
  if (low === undefined && high === undefined) {
    if (!hardMax) {
      return Math.min(100, Math.max(0, value));
    }
    return Math.min(100, Math.max(0, (value / hardMax) * 100));
  }
  if (low !== undefined && high !== undefined) {
    if (value >= low && value <= high) {
      return 100;
    }
    if (value < low) {
      return Math.max(0, Math.min(100, (value / low) * 100));
    }
    if (!hardMax || high >= hardMax) {
      return Math.max(0, 100 - (value - high) * 15);
    }
    const over = (value - high) / (hardMax - high);
    return Math.max(0, Math.min(100, 100 - over * 35));
  }
  if (low !== undefined) {
    return Math.max(0, Math.min(100, (value / low) * 100));
  }
  if (!hardMax || high === undefined || high <= 0) {
    return 100;
  }
  return Math.max(0, Math.min(100, 100 - ((value - high) / hardMax) * 30));
}

function satEquivalent(sat?: number, act?: number) {
  if (sat) {
    return sat;
  }
  if (!act) {
    return undefined;
  }
  return Math.round(800 + ((act - 16) / 20) * 800);
}

function buildActions(testing: TestingData, signalStrength: number, rigorIndex: number): RecommendedAction[] {
  const actions: RecommendedAction[] = [];

  if ((testing.satScore ?? 0) < 1450) {
    actions.push({ action: "Increase SAT prep by 2 hrs/week for 12 weeks", lift: 5.5, effort: "Medium" });
  }
  if (signalStrength < 70) {
    actions.push({ action: "Pursue one leadership role with documented impact", lift: 7.2, effort: "High" });
  }
  if (rigorIndex < 120) {
    actions.push({ action: "Swap 1 regular course to Honors/AP next year", lift: 4.8, effort: "Medium" });
  }

  actions.push({ action: "Strengthen narrative with 2 focused project tags", lift: 3.1, effort: "Low" });

  return actions.slice(0, 3);
}

export function runSimulation(input: SimInput): SimulationResult[] {
  const results: SimulationResult[] = [];

  for (const scenario of input.scenarios) {
    const adjustment = scenario.adjustments ?? {};
    const adjustedCourses = input.plan.courses.map((course, index) => {
      if ((adjustment.advancedCourseDelta ?? 0) <= 0 || course.level !== "Regular" || index >= (adjustment.advancedCourseDelta ?? 0)) {
        return course;
      }
      return { ...course, level: "Honors" as const };
    });

    const mergedPlan: AcademicPlanData = {
      ...input.plan,
      courses: scenario.planOverrides?.length ? scenario.planOverrides : adjustedCourses
    };
    const mergedActivities = scenario.activityOverrides?.length
      ? scenario.activityOverrides
      : input.activities.map((activity) => ({
          ...activity,
          hoursPerWeek: Math.max(0, activity.hoursPerWeek + (adjustment.activityHoursDelta ?? 0))
        }));
    const mergedTesting: TestingData = {
      ...input.testing,
      satScore: input.testing.satScore
        ? Math.max(400, Math.min(1600, input.testing.satScore + (adjustment.satDelta ?? 0)))
        : input.testing.satScore,
      prepHoursPerWeek: Math.max(0, input.testing.prepHoursPerWeek + (adjustment.prepHoursDelta ?? 0)),
      ...scenario.testingOverrides
    };

    const { unweighted, weighted, rigorIndex } = computeGpa(mergedPlan);
    const signalStrength = computeActivitySignal(mergedActivities);
    const testingScore = satTo100(mergedTesting.satScore, mergedTesting.actScore);
    const prepDiscipline = Math.min(100, mergedTesting.prepHoursPerWeek * 8);

    for (const target of input.targets) {
      const targetDifficulty = acceptanceDifficulty(target.acceptanceRate);
      const satValue = satEquivalent(mergedTesting.satScore, mergedTesting.actScore);
      const gpaAlignment = alignToRange(weighted, target.gpaLow, target.gpaHigh, 5);
      const satAlignment = satValue !== undefined ? alignToRange(satValue, target.satLow, target.satHigh, 1600) : testingScore;
      const baseWeight = target.weightPreset ?? (target.tier === "reach" ? 100 : target.tier === "target" ? 85 : 72);

      const rubric = {
        gpa: 0.3,
        rigor: 0.2,
        extracurricular: 0.2,
        testing: 0.15,
        discipline: 0.1,
        narrative: 0.05
      };

      const narrativeFit = Math.min(100, 55 + scenario.tags.length * 9);
      const contributionMap = [
        { label: "Weighted GPA fit", impact: Number((gpaAlignment * rubric.gpa).toFixed(1)) },
        { label: "Rigor profile", impact: Number((rigorIndex * rubric.rigor * 0.85).toFixed(1)) },
        { label: "Extracurricular signal", impact: Number((signalStrength * rubric.extracurricular).toFixed(1)) },
        { label: "Testing fit", impact: Number((satAlignment * rubric.testing).toFixed(1)) },
        { label: "Prep discipline", impact: Number((prepDiscipline * rubric.discipline).toFixed(1)) },
        { label: "Narrative coherence", impact: Number((narrativeFit * rubric.narrative).toFixed(1)) }
      ];
      let score = contributionMap.reduce((sum, item) => sum + item.impact, 0);

      score = score * (1 - targetDifficulty * 0.35) * (baseWeight / 100);
      const bounded = Number(Math.max(0, Math.min(100, score)).toFixed(1));

      const volatility = Number((6 + targetDifficulty * 8 - scenario.tags.length).toFixed(1));
      const low = Number(Math.max(0, bounded - volatility).toFixed(1));
      const high = Number(Math.min(100, bounded + volatility).toFixed(1));

      const topDrivers = contributionMap.sort((a, b) => b.impact - a.impact).slice(0, 3);

      results.push({
        targetSchoolId: target.id,
        targetSchoolName: target.name,
        scenarioId: scenario.id,
        scenarioName: scenario.name,
        score: bounded,
        uncertaintyLow: low,
        uncertaintyHigh: high,
        topDrivers,
        recommendations: buildActions(mergedTesting, signalStrength, rigorIndex)
      });
    }
  }

  return results;
}
