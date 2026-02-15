import { CourseLevel } from "@/types/academic";

export const STRENGTH_KEYS = ["Math", "Writing", "Science", "Leadership", "Creativity", "Discipline"];

export const COURSE_LEVELS: CourseLevel[] = ["Regular", "Honors", "AP", "IB", "Dual"];

export const GRADE_POINTS: Record<string, number> = {
  A: 4,
  B: 3,
  C: 2,
  D: 1
};

export const LEVEL_RIGOR: Record<CourseLevel, number> = {
  Regular: 1,
  Honors: 1.15,
  AP: 1.3,
  IB: 1.3,
  Dual: 1.25
};
