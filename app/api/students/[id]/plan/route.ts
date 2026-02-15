import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { academicPlanSchema } from "@/lib/validation";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const plan = await db.academicPlanVersion.findFirst({
    where: { studentId: id, isActive: true },
    orderBy: { version: "desc" }
  });

  return NextResponse.json({ plan: plan ?? null });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payload = await request.json();
  const parsed = academicPlanSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const plan = await db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SELECT pg_advisory_xact_lock(hashtext($1))", `plan:${id}`);
    const latest = await tx.academicPlanVersion.findFirst({
      where: { studentId: id },
      orderBy: { version: "desc" }
    });
    await tx.academicPlanVersion.updateMany({ where: { studentId: id, isActive: true }, data: { isActive: false } });
    return tx.academicPlanVersion.create({
      data: {
        studentId: id,
        version: (latest?.version ?? 0) + 1,
        isActive: true,
        data: parsed.data
      }
    });
  });

  return NextResponse.json({ plan });
}
