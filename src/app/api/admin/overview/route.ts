import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { computeLessonProgress, safeParseJson } from "@/lib/progress";

async function resolveAdminAppId(session: NonNullable<Awaited<ReturnType<typeof getSession>>>, request: Request) {
  const { searchParams } = new URL(request.url);
  const queryAppId = searchParams.get("appId");
  if (session.role === "SUPERADMIN") {
    if (queryAppId) return queryAppId;
    const first = await prisma.classroomApp.findFirst({ orderBy: { createdAt: "asc" } });
    return first?.id ?? null;
  }
  return session.appId;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "SUPERADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const appId = await resolveAdminAppId(session, request);
  if (!appId) {
    return NextResponse.json({ error: "No classroom selected" }, { status: 404 });
  }

  const [app, lessons, students, allApps] = await Promise.all([
    prisma.classroomApp.findUnique({ where: { id: appId } }),
    prisma.lesson.findMany({
      where: { appId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        words: { orderBy: { sortOrder: "asc" } },
        externalLinks: { orderBy: { sortOrder: "asc" } },
        progress: true,
      },
    }),
    prisma.user.findMany({
      where: { appId, role: "STUDENT" },
      orderBy: { createdAt: "desc" },
      include: { progress: true },
    }),
    session.role === "SUPERADMIN"
      ? prisma.classroomApp.findMany({
          orderBy: { createdAt: "asc" },
          select: { id: true, name: true, slug: true },
        })
      : Promise.resolve([]),
  ]);

  const totalWords = lessons.reduce((acc, l) => acc + l.words.length, 0);

  const studentRows = students.map((student) => {
    let totalPct = 0;
    let mastered = 0;
    for (const lesson of lessons) {
      const prog = student.progress.find((p) => p.lessonId === lesson.id);
      const summary = computeLessonProgress(
        prog
          ? {
              learnIndex: prog.learnIndex,
              p2Stars: safeParseJson<Record<string, number>>(prog.p2Stars, {}),
              p3Score: prog.p3Score,
              p4LinksCount: prog.p4LinksCount,
            }
          : null,
        lesson.words.length,
        lesson.externalLinks.length
      );
      totalPct += summary.percentage;
      if (summary.percentage >= 100) mastered += 1;
    }
    const avgProgress = lessons.length > 0 ? Math.round(totalPct / lessons.length) : 0;

    return {
      id: student.id,
      accountId: student.accountId,
      email: student.email,
      displayName: student.displayName,
      isActive: student.isActive,
      createdAt: student.createdAt,
      masteredCount: mastered,
      totalLessons: lessons.length,
      avgProgress,
    };
  });

  const avgClassProgress =
    studentRows.length > 0
      ? Math.round(
          studentRows.reduce((acc, s) => acc + s.avgProgress, 0) / studentRows.length
        )
      : 0;

  return NextResponse.json({
    app,
    allApps,
    stats: {
      lessonCount: lessons.length,
      wordCount: totalWords,
      studentCount: students.length,
      avgClassProgress,
    },
    lessons: lessons.map((l) => ({
      id: l.id,
      title: l.title,
      subtitle: l.subtitle,
      icon: l.icon,
      sortOrder: l.sortOrder,
      isPublished: l.isPublished,
      words: l.words,
      externalLinks: l.externalLinks,
    })),
    students: studentRows,
  });
}
