import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { runSimulation } from "../lib/simulation";
import { generateReportPdf } from "../lib/pdf";
import { AcademicPlanData, ScenarioData, SimulationResult } from "../types/academic";

function basePlan(expectedGrade: "A" | "B" = "A"): AcademicPlanData {
  return {
    schoolRule: {
      honorsWeight: 0.5,
      apWeight: 1,
      ibWeight: 1,
      dualWeight: 0.75,
      regularWeight: 0
    },
    courses: [
      {
        id: "course-1",
        year: 11,
        courseName: "Biology",
        level: "AP",
        credits: 1,
        expectedGrade
      }
    ]
  };
}

describe("simulation rubric", () => {
  it("uses GPA upper bound when target range is provided", () => {
    const scenarios: ScenarioData[] = [{ id: "s1", name: "Baseline", tags: [] }];

    const withUpperBound = runSimulation({
      plan: basePlan("A"),
      activities: [],
      testing: { satScore: 1500, prepHoursPerWeek: 4 },
      targets: [{ id: "t1", name: "Target A", tier: "target", gpaLow: 3.8, gpaHigh: 4.0, satLow: 1450 }],
      scenarios
    })[0];

    const noUpperBound = runSimulation({
      plan: basePlan("A"),
      activities: [],
      testing: { satScore: 1500, prepHoursPerWeek: 4 },
      targets: [{ id: "t2", name: "Target B", tier: "target", gpaLow: 3.8, satLow: 1450 }],
      scenarios
    })[0];

    expect(withUpperBound.score).toBeLessThan(noUpperBound.score);
  });

  it("returns top drivers from actual largest contributions", () => {
    const result = runSimulation({
      plan: { ...basePlan("B"), courses: [] },
      activities: [],
      testing: { satScore: 1600, prepHoursPerWeek: 0 },
      targets: [{ id: "t1", name: "Target", tier: "target", acceptanceRate: 80 }],
      scenarios: [{ id: "s1", name: "Testing-heavy", tags: [] }]
    })[0];

    expect(result.topDrivers).toHaveLength(3);
    expect(result.topDrivers[0].label).toBe("Testing fit");
  });
});

describe("pdf export", () => {
  it("paginates when simulation rows exceed one page", async () => {
    const results: SimulationResult[] = Array.from({ length: 120 }).map((_, index) => ({
      targetSchoolId: `school-${index}`,
      targetSchoolName: `School ${index}`,
      scenarioId: `scenario-${index % 3}`,
      scenarioName: `Scenario ${index % 3}`,
      score: 50,
      uncertaintyLow: 42,
      uncertaintyHigh: 58,
      topDrivers: [],
      recommendations: []
    }));

    const pdfBuffer = await generateReportPdf({
      studentName: "Test Student",
      generatedAt: new Date("2026-02-15T00:00:00.000Z").toISOString(),
      summary: "Long simulation export",
      results
    });

    const pdf = await PDFDocument.load(pdfBuffer);
    expect(pdf.getPageCount()).toBeGreaterThan(1);
  });
});
