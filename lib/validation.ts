import { z } from "zod";

export const studentSchema = z.object({
  parentId: z.string().optional(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  demographics: z.string().optional(),
  grade: z.number().min(6).max(12),
  graduationYear: z.number().min(2026).max(2040),
  strengths: z.record(z.string(), z.number().min(0).max(10)),
  timeBudgetHoursPerWeek: z.number().min(1).max(80),
  stressTolerance: z.number().min(0).max(10),
  intendedMajors: z.array(z.string()).default([])
});

export const courseSchema = z.object({
  id: z.string(),
  year: z.union([z.literal(9), z.literal(10), z.literal(11), z.literal(12)]),
  courseName: z.string().min(1),
  level: z.enum(["Regular", "Honors", "AP", "IB", "Dual"]),
  credits: z.number().min(0.5).max(2),
  expectedGrade: z.enum(["A", "B", "C", "D"])
});

export const academicPlanSchema = z.object({
  schoolRule: z.object({
    honorsWeight: z.number(),
    apWeight: z.number(),
    ibWeight: z.number(),
    dualWeight: z.number(),
    regularWeight: z.number()
  }),
  courses: z.array(courseSchema)
});

export const activitySchema = z.array(
  z.object({
    id: z.string().optional(),
    name: z.string().min(1),
    category: z.string().min(1),
    hoursPerWeek: z.number().min(0).max(40),
    weeksPerYear: z.number().min(0).max(52),
    level: z.enum(["school", "regional", "state", "national", "international"]),
    role: z.enum(["member", "leader", "captain", "founder"]),
    continuityYears: z.number().min(0).max(6),
    achievements: z.string().optional()
  })
);

export const testingSchema = z.object({
  psatScore: z.number().min(320).max(1520).optional(),
  satScore: z.number().min(400).max(1600).optional(),
  actScore: z.number().min(1).max(36).optional(),
  plannedDate: z.string().optional(),
  prepHoursPerWeek: z.number().min(0).max(30)
});

export const targetSchema = z.array(
  z.object({
    id: z.string().optional(),
    name: z.string().min(1),
    tier: z.enum(["safety", "target", "reach"]),
    acceptanceRate: z.number().min(1).max(100).optional(),
    gpaLow: z.number().min(0).max(5).optional(),
    gpaHigh: z.number().min(0).max(5).optional(),
    satLow: z.number().min(400).max(1600).optional(),
    satHigh: z.number().min(400).max(1600).optional(),
    weightPreset: z.number().min(20).max(100).optional()
  })
);

export const scenarioSchema = z.array(
  z.object({
    id: z.string().optional(),
    name: z.string().min(1),
    tags: z.array(z.string()).default([]),
    adjustments: z
      .object({
        advancedCourseDelta: z.number().min(-2).max(4).optional(),
        activityHoursDelta: z.number().min(-10).max(12).optional(),
        satDelta: z.number().min(-200).max(200).optional(),
        prepHoursDelta: z.number().min(-8).max(10).optional()
      })
      .optional(),
    planOverrides: z.array(courseSchema).optional(),
    activityOverrides: activitySchema.optional(),
    testingOverrides: testingSchema.partial().optional()
  })
);

export const simulateRequestSchema = z.object({
  studentId: z.string().min(1),
  plan: academicPlanSchema.optional(),
  activities: activitySchema.optional(),
  testing: testingSchema.optional(),
  targets: targetSchema.optional(),
  scenarios: scenarioSchema.optional()
});
