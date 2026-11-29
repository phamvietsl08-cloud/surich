import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const app = await prisma.classroomApp.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      name: true,
      tagline: true,
      logoPath: true,
      accentColor: true,
      isActive: true,
    },
  });

  if (!app || !app.isActive) {
    return NextResponse.json({ error: "Classroom not found" }, { status: 404 });
  }

  return NextResponse.json({ app });
}
