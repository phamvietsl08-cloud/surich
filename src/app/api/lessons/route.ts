import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { computeLessonProgress, safeParseJson } from "@/lib/progress";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const requestedAppId = searchParams.get("appId");
  const appId =
    session.role === "SUPERADMIN" && requestedAppId
      ? requestedAppId
      : session.appId;

  if (!appId) {
    return NextResponse.json({ lessons: [] });
  }

  const lessons = await prisma.lesson.findMany({
    where: {
      appId,
      ...(session.role === "STUDENT" ? { isPublished: true } : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      words: { orderBy: { sortOrder: "asc" } },
      externalLinks: { orderBy: { sortOrder: "asc" } },
      progress: {
        where: { userId: session.userId },
      },
    },
  });

  const payload = lessons.map((lesson) => {
    const raw = lesson.progress[0];
    const p2Stars = safeParseJson<Record<string, number>>(raw?.p2Stars, {});
    const summary = computeLessonProgress(
      raw
        ? {
            learnIndex: raw.learnIndex,
            p2Stars,
            p3Score: raw.p3Score,
            p4LinksCount: raw.p4LinksCount,
          }
        : null,
      lesson.words.length,
      lesson.externalLinks.length
    );

    return {
      id: lesson.id,
      title: lesson.title,
      subtitle: lesson.subtitle,
      icon: lesson.icon,
      sortOrder: lesson.sortOrder,
      isPublished: lesson.isPublished,
      wordCount: lesson.words.length,
      linkCount: lesson.externalLinks.length,
      progress: summary,
    };
  });

  return NextResponse.json({ lessons: payload });
}
