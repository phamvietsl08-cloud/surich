import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { computeLessonProgress, safeParseJson } from "@/lib/progress";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: {
      app: { select: { id: true, slug: true, name: true, logoPath: true } },
      words: { orderBy: { sortOrder: "asc" } },
      externalLinks: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  if (session.role !== "SUPERADMIN" && lesson.appId !== session.appId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rawProgress = await prisma.userProgress.findUnique({
    where: {
      userId_lessonId: {
        userId: session.userId,
        lessonId: lesson.id,
      },
    },
  });

  const p2Stars = safeParseJson<Record<string, number>>(rawProgress?.p2Stars, {});
  const p2Scores = safeParseJson<Record<string, number>>(rawProgress?.p2Scores, {});
  const p4OpenedIds = safeParseJson<string[]>(rawProgress?.p4OpenedIds, []);

  const userProgress = {
    learnIndex: rawProgress?.learnIndex ?? 0,
    p2Stars,
    p2Scores,
    p3Score: rawProgress?.p3Score ?? 0,
    p3Correct: rawProgress?.p3Correct ?? 0,
    p3Completed: rawProgress?.p3Completed ?? false,
    p4LinksCount: rawProgress?.p4LinksCount ?? 0,
    p4OpenedIds,
  };

  const summary = computeLessonProgress(
    userProgress,
    lesson.words.length,
    lesson.externalLinks.length
  );

  return NextResponse.json({
    lesson,
    userProgress,
    summary,
  });
}
