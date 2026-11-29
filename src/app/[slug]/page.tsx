import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FileQuestion } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { computeLessonProgress, safeParseJson } from "@/lib/progress";
import { ClassroomDashboardClient } from "@/components/ClassroomDashboardClient";

export const dynamic = "force-dynamic";

export default async function ClassroomSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const app = await prisma.classroomApp.findUnique({
    where: { slug },
  });

  if (!app || !app.isActive) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="max-w-md w-full text-center bg-white rounded-3xl p-10 shadow-xl border border-slate-200/70">
          <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-rose-50 flex items-center justify-center">
            <FileQuestion className="w-9 h-9 text-rose-500" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Classroom Not Found
          </h1>
          <p className="text-slate-500 text-sm mt-2.5 leading-relaxed">
            The code or link you entered does not match an active school classroom.
          </p>
          <Link
            href="/"
            className="mt-7 inline-flex items-center justify-center h-11 px-6 rounded-xl bg-primary hover:bg-green-600 text-white font-bold text-sm shadow-md transition-all"
          >
            Enter Another Code
          </Link>
        </div>
      </main>
    );
  }

  const session = await getSession();
  if (!session) {
    redirect("/");
  }

  // Students can only view their own classroom
  if (session.role === "STUDENT" && session.appId !== app.id) {
    if (session.appSlug) {
      redirect(`/${session.appSlug}`);
    }
    redirect("/");
  }

  const lessons = await prisma.lesson.findMany({
    where: { appId: app.id, isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      words: { select: { id: true } },
      externalLinks: { select: { id: true } },
      progress: {
        where: { userId: session.userId },
      },
    },
  });

  const lessonCards = lessons.map((lesson) => {
    const raw = lesson.progress[0];
    const summary = computeLessonProgress(
      raw
        ? {
            learnIndex: raw.learnIndex,
            p2Stars: safeParseJson<Record<string, number>>(raw.p2Stars, {}),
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
      wordCount: lesson.words.length,
      progress: summary,
    };
  });

  return (
    <ClassroomDashboardClient
      app={{
        id: app.id,
        slug: app.slug,
        name: app.name,
        logoPath: app.logoPath,
      }}
      user={{
        displayName: session.displayName,
        role: session.role,
      }}
      lessons={lessonCards}
    />
  );
}
