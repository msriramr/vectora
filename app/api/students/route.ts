import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { studentSchema } from "@/lib/validation";
import { z } from "zod";

const createStudentSchema = studentSchema.extend({
  parentId: z.string().min(1)
});

export async function GET(request: NextRequest) {
  const parentId = request.nextUrl.searchParams.get("parentId");
  if (!parentId) {
    return NextResponse.json({ error: "parentId is required" }, { status: 400 });
  }

  const parent = await db.parentAccount.findUnique({ where: { id: parentId } });
  if (!parent) {
    return NextResponse.json({ error: "Parent not found" }, { status: 404 });
  }

  const students = await db.student.findMany({
    where: { parentId },
    orderBy: { updatedAt: "desc" }
  });

  return NextResponse.json({ parent, students });
}

export async function POST(request: NextRequest) {
  const payload = await request.json();
  const parsed = createStudentSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const parent = await db.parentAccount.findUnique({ where: { id: parsed.data.parentId } });
  if (!parent) {
    return NextResponse.json({ error: "Parent not found" }, { status: 404 });
  }

  const student = await db.student.create({
    data: {
      parentId: parsed.data.parentId,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      demographics: parsed.data.demographics,
      grade: parsed.data.grade,
      graduationYear: parsed.data.graduationYear,
      strengths: parsed.data.strengths,
      timeBudgetHoursPerWeek: parsed.data.timeBudgetHoursPerWeek,
      stressTolerance: parsed.data.stressTolerance,
      intendedMajors: parsed.data.intendedMajors
    }
  });

  await db.academicPlanVersion.create({
    data: {
      studentId: student.id,
      version: 1,
      isActive: true,
      data: {
        schoolRule: {
          honorsWeight: 0.5,
          apWeight: 1,
          ibWeight: 1,
          dualWeight: 0.75,
          regularWeight: 0
        },
        courses: []
      }
    }
  });

  return NextResponse.json({ student }, { status: 201 });
}
