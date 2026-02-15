import { AcademicPlanData, ActivityEntry } from "@/types/academic";
import { GRADE_POINTS, LEVEL_RIGOR } from "@/lib/constants";

export function computeGpa(plan: AcademicPlanData) {
  if (!plan.courses.length) {
    return { unweighted: 0, weighted: 0, rigorIndex: 0 };
  }

  let credits = 0;
  let unweightedSum = 0;
  let weightedSum = 0;
  let rigorSum = 0;

  for (const course of plan.courses) {
    const gradePoints = GRADE_POINTS[course.expectedGrade] ?? 0;
    const weight =
      course.level === "Honors"
        ? plan.schoolRule.honorsWeight
        : course.level === "AP"
          ? plan.schoolRule.apWeight
          : course.level === "IB"
            ? plan.schoolRule.ibWeight
            : course.level === "Dual"
              ? plan.schoolRule.dualWeight
              : plan.schoolRule.regularWeight;

    credits += course.credits;
    unweightedSum += gradePoints * course.credits;
    weightedSum += (gradePoints + weight) * course.credits;
    rigorSum += LEVEL_RIGOR[course.level] * course.credits;
  }

  return {
    unweighted: Number((unweightedSum / credits).toFixed(2)),
    weighted: Number((weightedSum / credits).toFixed(2)),
    rigorIndex: Number(((rigorSum / credits) * 100).toFixed(1))
  };
}

export function computeActivitySignal(activities: ActivityEntry[]) {
  if (!activities.length) {
    return 0;
  }

  const levelFactor: Record<string, number> = {
    school: 1,
    regional: 1.2,
    state: 1.4,
    national: 1.7,
    international: 2
  };

  const roleFactor: Record<string, number> = {
    member: 1,
    leader: 1.35,
    captain: 1.45,
    founder: 1.6
  };

  const raw = activities.reduce((total, activity) => {
    const base = (activity.hoursPerWeek * activity.weeksPerYear) / 100;
    const continuity = 1 + Math.min(activity.continuityYears, 4) * 0.12;
    const achievementBoost = activity.achievements?.trim() ? 1.1 : 1;
    return total + base * (levelFactor[activity.level] ?? 1) * (roleFactor[activity.role] ?? 1) * continuity * achievementBoost;
  }, 0);

  return Number(Math.min(100, raw * 4.5).toFixed(1));
}
