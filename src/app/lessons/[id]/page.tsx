import React from "react";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { safeParseJson } from "@/lib/progress";
import { LessonWorkspaceClient } from "@/components/lesson/LessonWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/");
  }

  const { id } = await params;
  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: {
      app: { select: { id: true, slug: true, name: true, logoPath: true } },
      words: { orderBy: { sortOrder: "asc" } },
      externalLinks: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!lesson) {
    notFound();
  }

  if (session.role !== "SUPERADMIN" && lesson.appId !== session.appId) {
    if (session.appSlug) redirect(`/${session.appSlug}`);
    redirect("/");
  }

  const rawProgress = await prisma.userProgress.findUnique({
    where: {
      userId_lessonId: {
        userId: session.userId,
        lessonId: lesson.id,
      },
    },
  });

  const initialProgress = {
    learnIndex: rawProgress?.learnIndex ?? 0,
    p2Stars: safeParseJson<Record<string, number>>(rawProgress?.p2Stars, {}),
    p2Scores: safeParseJson<Record<string, number>>(rawProgress?.p2Scores, {}),
    p3Score: rawProgress?.p3Score ?? 0,
    p3Correct: rawProgress?.p3Correct ?? 0,
    p3Completed: rawProgress?.p3Completed ?? false,
    p4LinksCount: rawProgress?.p4LinksCount ?? 0,
    p4OpenedIds: safeParseJson<string[]>(rawProgress?.p4OpenedIds, []),
  };

  return (
    <LessonWorkspaceClient
      lesson={{
        id: lesson.id,
        title: lesson.title,
        subtitle: lesson.subtitle,
        appSlug: lesson.app.slug,
        appName: lesson.app.name,
        words: lesson.words.map((w) => ({
          id: w.id,
          text: w.text,
          phonetic: w.phonetic,
          image: w.image,
        })),
        externalLinks: lesson.externalLinks.map((l) => ({
          id: l.id,
          label: l.label,
          url: l.url,
        })),
      }}
      user={{ displayName: session.displayName }}
      initialProgress={initialProgress}
    />
  );
}
