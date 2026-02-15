import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { SimulationResult } from "@/types/academic";

interface ReportInput {
  studentName: string;
  generatedAt: string;
  summary: string;
  results: SimulationResult[];
}

export async function generateReportPdf(input: ReportInput) {
  const doc = await PDFDocument.create();
  let currentPage = doc.addPage([612, 792]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let y = 760;
  currentPage.drawText("Vectora - Academic Optimizer Report", { x: 40, y, size: 20, font: bold, color: rgb(0.1, 0.36, 0.34) });
  y -= 24;
  currentPage.drawText(`Student: ${input.studentName}`, { x: 40, y, size: 11, font });
  y -= 14;
  currentPage.drawText(`Generated: ${input.generatedAt}`, { x: 40, y, size: 10, font, color: rgb(0.4, 0.4, 0.4) });
  y -= 20;

  const summaryLines = input.summary.match(/.{1,95}(\s|$)/g) ?? [input.summary];
  for (const line of summaryLines.slice(0, 4)) {
    currentPage.drawText(line.trim(), { x: 40, y, size: 10, font });
    y -= 13;
  }

  y -= 8;
  currentPage.drawText("Scenario Outcomes", { x: 40, y, size: 13, font: bold });
  y -= 16;

  for (const result of input.results) {
    if (y < 48) {
      currentPage = doc.addPage([612, 792]);
      y = 760;
      currentPage.drawText("Vectora - Academic Optimizer Report (cont.)", { x: 40, y, size: 14, font: bold });
      y -= 20;
    }

    const row = `${result.targetSchoolName} | ${result.scenarioName} | Score ${result.score} (${result.uncertaintyLow}-${result.uncertaintyHigh})`;
    currentPage.drawText(row, { x: 40, y, size: 9.5, font });
    y -= 12;
  }

  return Buffer.from(await doc.save());
}
