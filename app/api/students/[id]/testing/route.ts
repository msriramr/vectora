import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { testingSchema } from "@/lib/validation";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const testing = await db.testingProfile.findUnique({ where: { studentId: id } });
  return NextResponse.json({ testing });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payload = await request.json();
  const parsed = testingSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const testing = await db.testingProfile.upsert({
    where: { studentId: id },
    update: {
      ...parsed.data,
      plannedDate: parsed.data.plannedDate ? new Date(parsed.data.plannedDate) : null
    },
    create: {
      studentId: id,
      ...parsed.data,
      plannedDate: parsed.data.plannedDate ? new Date(parsed.data.plannedDate) : null
    }
  });

  return NextResponse.json({ testing });
}
