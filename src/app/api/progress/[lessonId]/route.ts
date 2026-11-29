import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { computeLessonProgress, safeParseJson } from "@/lib/progress";

export async function PUT(
  request: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { lessonId } = await context.params;
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      words: { select: { id: true } },
      externalLinks: { select: { id: true } },
    },
  });

  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  if (session.role !== "SUPERADMIN" && lesson.appId !== session.appId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const existing = await prisma.userProgress.findUnique({
    where: {
      userId_lessonId: {
        userId: session.userId,
        lessonId,
      },
    },
  });

  const currentStars = safeParseJson<Record<string, number>>(existing?.p2Stars, {});
  const currentScores = safeParseJson<Record<string, number>>(existing?.p2Scores, {});
  const currentOpened = safeParseJson<string[]>(existing?.p4OpenedIds, []);

  const nextLearnIndex =
    typeof body.learnIndex === "number"
      ? Math.max(0, Math.min(body.learnIndex, lesson.words.length))
      : existing?.learnIndex ?? 0;

  let nextStars = currentStars;
  if (body.resetSpeak === true) {
    nextStars = {};
  } else if (body.p2Stars && typeof body.p2Stars === "object") {
    nextStars = { ...currentStars };
    for (const [k, v] of Object.entries(body.p2Stars)) {
      if (typeof v === "number") {
        nextStars[k] = Math.max(nextStars[k] ?? 0, Math.min(5, Math.max(0, v)));
      }
    }
  }

  let nextScores = currentScores;
  if (body.resetSpeak === true) {
    nextScores = {};
  } else if (body.p2Scores && typeof body.p2Scores === "object") {
    nextScores = { ...currentScores };
    for (const [k, v] of Object.entries(body.p2Scores)) {
      if (typeof v === "number") {
        nextScores[k] = Math.max(nextScores[k] ?? 0, Math.min(100, Math.max(0, v)));
      }
    }
  }

  const nextP3Score =
    body.resetQuiz === true
      ? 0
      : typeof body.p3Score === "number"
        ? Math.max(existing?.p3Score ?? 0, Math.min(100, Math.max(0, Math.round(body.p3Score))))
        : existing?.p3Score ?? 0;

  const nextP3Correct =
    body.resetQuiz === true
      ? 0
      : typeof body.p3Correct === "number"
        ? Math.max(existing?.p3Correct ?? 0, Math.max(0, body.p3Correct))
        : existing?.p3Correct ?? 0;

  const nextP3Completed =
    body.resetQuiz === true
      ? false
      : typeof body.p3Completed === "boolean"
        ? existing?.p3Completed || body.p3Completed
        : existing?.p3Completed ?? false;

  let nextOpened = currentOpened;
  if (typeof body.openedLinkId === "string" && body.openedLinkId) {
    if (!nextOpened.includes(body.openedLinkId)) {
      nextOpened = [...nextOpened, body.openedLinkId];
    }
  }

  const nextP4LinksCount = Math.max(
    nextOpened.length,
    typeof body.p4LinksCount === "number" ? body.p4LinksCount : existing?.p4LinksCount ?? 0
  );

  const saved = await prisma.userProgress.upsert({
    where: {
      userId_lessonId: {
        userId: session.userId,
        lessonId,
      },
    },
    create: {
      userId: session.userId,
      lessonId,
      learnIndex: nextLearnIndex,
      p2Stars: JSON.stringify(nextStars),
      p2Scores: JSON.stringify(nextScores),
      p3Score: nextP3Score,
      p3Correct: nextP3Correct,
      p3Completed: nextP3Completed,
      p4LinksCount: nextP4LinksCount,
      p4OpenedIds: JSON.stringify(nextOpened),
    },
    update: {
      learnIndex: nextLearnIndex,
      p2Stars: JSON.stringify(nextStars),
      p2Scores: JSON.stringify(nextScores),
      p3Score: nextP3Score,
      p3Correct: nextP3Correct,
      p3Completed: nextP3Completed,
      p4LinksCount: nextP4LinksCount,
      p4OpenedIds: JSON.stringify(nextOpened),
    },
  });

  const userProgress = {
    learnIndex: saved.learnIndex,
    p2Stars: nextStars,
    p2Scores: nextScores,
    p3Score: saved.p3Score,
    p3Correct: saved.p3Correct,
    p3Completed: saved.p3Completed,
    p4LinksCount: saved.p4LinksCount,
    p4OpenedIds: nextOpened,
  };

  const summary = computeLessonProgress(
    userProgress,
    lesson.words.length,
    lesson.externalLinks.length
  );

  return NextResponse.json({ userProgress, summary });
}
