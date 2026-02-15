import { NextRequest, NextResponse } from "next/server";
import { generateReportPdf } from "@/lib/pdf";
import { SimulationResult } from "@/types/academic";

export async function POST(request: NextRequest) {
  const payload = await request.json();
  const studentName = payload.studentName as string;
  const summary = payload.summary as string;
  const results = payload.results as SimulationResult[];

  if (!studentName || !Array.isArray(results)) {
    return NextResponse.json({ error: "studentName and results are required" }, { status: 400 });
  }

  const pdfBuffer = await generateReportPdf({
    studentName,
    generatedAt: new Date().toISOString(),
    summary: summary ?? "This report summarizes relative admissions readiness across targets and scenarios.",
    results
  });

  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="vectora-academic-optimizer-${Date.now()}.pdf"`
    }
  });
}
