import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [apps, admins, totalStudents, totalLessons, totalWords] = await Promise.all([
    prisma.classroomApp.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            lessons: true,
            users: true,
          },
        },
        users: {
          select: { role: true },
        },
      },
    }),
    prisma.user.findMany({
      where: { role: { in: ["ADMIN", "SUPERADMIN"] } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        accountId: true,
        email: true,
        displayName: true,
        role: true,
        isActive: true,
        appId: true,
        app: { select: { id: true, name: true, slug: true } },
        createdAt: true,
      },
    }),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.lesson.count(),
    prisma.word.count(),
  ]);

  return NextResponse.json({
    stats: {
      appCount: apps.length,
      studentCount: totalStudents,
      adminCount: admins.filter((a) => a.role === "ADMIN").length,
      lessonCount: totalLessons,
      wordCount: totalWords,
    },
    apps: apps.map((app) => ({
      id: app.id,
      slug: app.slug,
      name: app.name,
      tagline: app.tagline,
      logoPath: app.logoPath,
      accentColor: app.accentColor,
      isActive: app.isActive,
      createdAt: app.createdAt,
      lessonCount: app._count.lessons,
      studentCount: app.users.filter((u) => u.role === "STUDENT").length,
      adminCount: app.users.filter((u) => u.role === "ADMIN").length,
    })),
    admins,
  });
}
