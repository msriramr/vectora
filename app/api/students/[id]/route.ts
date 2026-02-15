import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { studentSchema } from "@/lib/validation";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const student = await db.student.findUnique({
    where: { id },
    include: {
      testing: true,
      activities: true,
      targets: true,
      plans: { orderBy: { version: "desc" }, take: 1 },
      scenarios: { where: { isActive: true }, orderBy: [{ version: "desc" }, { name: "asc" }] }
    }
  });

  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  return NextResponse.json({ student });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payload = await request.json();
  const parsed = studentSchema.partial().safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const student = await db.student.update({
    where: { id },
    data: parsed.data
  });

  return NextResponse.json({ student });
}
