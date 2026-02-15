import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const parentSchema = z.object({
  name: z.string().min(1),
  email: z.string().email()
});

export async function GET() {
  const parents = await db.parentAccount.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      _count: {
        select: { students: true }
      }
    }
  });

  return NextResponse.json({ parents });
}

export async function POST(request: NextRequest) {
  const payload = await request.json();
  const parsed = parentSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const existing = await db.parentAccount.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return NextResponse.json({ error: "Parent email already exists" }, { status: 409 });
  }

  const parent = await db.parentAccount.create({ data: parsed.data });
  return NextResponse.json({ parent }, { status: 201 });
}
