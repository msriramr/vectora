import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { scenarioSchema } from "@/lib/validation";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const scenarios = await db.scenarioVersion.findMany({
    where: { studentId: id, isActive: true },
    orderBy: [{ version: "desc" }, { name: "asc" }]
  });
  return NextResponse.json({ scenarios });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payload = await request.json();
  const parsed = scenarioSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const created = await db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SELECT pg_advisory_xact_lock(hashtext($1))", `scenario:${id}`);
    const latestVersion = await tx.scenarioVersion.findFirst({ where: { studentId: id }, orderBy: { version: "desc" } });
    const nextVersion = (latestVersion?.version ?? 0) + 1;
    await tx.scenarioVersion.updateMany({ where: { studentId: id, isActive: true }, data: { isActive: false } });

    return Promise.all(
      parsed.data.map((item) =>
        tx.scenarioVersion.create({
          data: {
            studentId: id,
            version: nextVersion,
            name: item.name,
            isActive: true,
            data: {
              id: item.id ?? crypto.randomUUID(),
              name: item.name,
              tags: item.tags,
              adjustments: item.adjustments,
              planOverrides: item.planOverrides,
              activityOverrides: item.activityOverrides,
              testingOverrides: item.testingOverrides
            }
          }
        })
      )
    );
  });

  return NextResponse.json({ scenarios: created });
}
