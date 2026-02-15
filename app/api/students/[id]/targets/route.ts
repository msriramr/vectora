import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { targetSchema } from "@/lib/validation";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const targets = await db.targetUniversity.findMany({ where: { studentId: id }, orderBy: { updatedAt: "desc" } });
  return NextResponse.json({ targets });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payload = await request.json();
  const parsed = targetSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  await db.targetUniversity.deleteMany({ where: { studentId: id } });

  if (parsed.data.length) {
    await db.targetUniversity.createMany({
      data: parsed.data.map((item) => ({
        studentId: id,
        name: item.name,
        tier: item.tier,
        acceptanceRate: item.acceptanceRate,
        gpaLow: item.gpaLow,
        gpaHigh: item.gpaHigh,
        satLow: item.satLow,
        satHigh: item.satHigh,
        weightPreset: item.weightPreset
      }))
    });
  }

  const targets = await db.targetUniversity.findMany({ where: { studentId: id }, orderBy: { updatedAt: "desc" } });
  return NextResponse.json({ targets });
}
