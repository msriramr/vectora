import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { activitySchema } from "@/lib/validation";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const activities = await db.activity.findMany({ where: { studentId: id }, orderBy: { updatedAt: "desc" } });
  return NextResponse.json({ activities });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payload = await request.json();
  const parsed = activitySchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  await db.activity.deleteMany({ where: { studentId: id } });

  if (!parsed.data.length) {
    return NextResponse.json({ activities: [] });
  }

  await db.activity.createMany({
    data: parsed.data.map((item) => ({
      studentId: id,
      name: item.name,
      category: item.category,
      hoursPerWeek: item.hoursPerWeek,
      weeksPerYear: item.weeksPerYear,
      level: item.level,
      role: item.role,
      continuityYears: item.continuityYears,
      achievements: item.achievements
    }))
  });

  const activities = await db.activity.findMany({ where: { studentId: id }, orderBy: { updatedAt: "desc" } });
  return NextResponse.json({ activities });
}
