import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const data: Record<string, unknown> = {};

  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (typeof body.tagline === "string") data.tagline = body.tagline.trim();
  if (typeof body.logoPath === "string" && body.logoPath.trim()) {
    data.logoPath = body.logoPath.trim();
  }
  if (typeof body.accentColor === "string" && body.accentColor.trim()) {
    data.accentColor = body.accentColor.trim();
  }
  if (typeof body.isActive === "boolean") data.isActive = body.isActive;

  const updated = await prisma.classroomApp.update({
    where: { id },
    data,
  });

  return NextResponse.json({ app: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  await prisma.classroomApp.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
