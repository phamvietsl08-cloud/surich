"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  LogOut,
  CheckCircle2,
  Star,
  LayoutDashboard,
  BookOpen,
} from "lucide-react";
import type { LessonProgressSummary } from "@/lib/progress";

interface ClassroomCardLesson {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  wordCount: number;
  progress: LessonProgressSummary;
}

interface Props {
  app: {
    id: string;
    slug: string;
    name: string;
    logoPath: string;
  };
  user: {
    displayName: string;
    role: "STUDENT" | "ADMIN" | "SUPERADMIN";
  };
  lessons: ClassroomCardLesson[];
}

export function ClassroomDashboardClient({ app, user, lessons }: Props) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const masteredCount = lessons.filter(
    (l) => l.progress.status === "completed"
  ).length;
  const masteryPct =
    lessons.length > 0 ? Math.round((masteredCount / lessons.length) * 100) : 0;

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f7f9f8]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Top Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div className="flex-1 max-w-md">
            <div className="flex items-center gap-3.5 mb-3">
              <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 p-1 shadow-sm flex items-center justify-center overflow-hidden shrink-0">
                <img
                  src={app.logoPath}
                  alt={app.name}
                  className="w-full h-full object-contain rounded-lg"
                />
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
                {app.name}
              </h1>
            </div>

            {/* Lessons Mastered Bar */}
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-1.5">
                <span>Lessons Mastered</span>
                <span>
                  {masteredCount} / {lessons.length}
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={masteryPct}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-4 w-full rounded-full bg-white border-2 border-primary/20 overflow-hidden p-0.5"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${Math.max(masteryPct, masteredCount > 0 ? 4 : 0)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right User Controls */}
          <div className="flex items-center gap-3 self-start md:self-center flex-wrap">
            {user.role !== "STUDENT" && (
              <Link
                href={
                  user.role === "SUPERADMIN"
                    ? "/superadmin/dashboard"
                    : "/admin/dashboard"
                }
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm transition-all"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Admin Panel</span>
              </Link>
            )}
            <div className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold text-slate-700">
              <User className="w-4 h-4 text-slate-500" />
              <span>Hi, {user.displayName}</span>
            </div>
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold transition-all active:scale-[0.98]"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Lesson Grid */}
        {lessons.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-14 text-center shadow-sm">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-700">No Lessons Yet</h2>
            <p className="text-sm text-slate-500 mt-1">
              Your teacher has not published any lessons in this classroom yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
            {lessons.map((lesson) => {
              const { percentage, status, statusLabel } = lesson.progress;

              const topBarClass =
                status === "completed"
                  ? "bg-green-500"
                  : status === "in_progress_high"
                    ? "bg-blue-500"
                    : status === "in_progress_low"
                      ? "bg-orange-500"
                      : "bg-slate-200";

              const progressBarClass =
                status === "completed"
                  ? "bg-green-500"
                  : status === "in_progress_high"
                    ? "bg-blue-500"
                    : status === "in_progress_low"
                      ? "bg-orange-500"
                      : "bg-slate-200";

              const pctTextClass =
                status === "completed"
                  ? "text-green-600"
                  : "text-slate-700";

              return (
                <Link
                  key={lesson.id}
                  href={`/lessons/${lesson.id}`}
                  className="group relative flex flex-col rounded-3xl border border-slate-200/70 bg-white/95 backdrop-blur shadow-sm hover:shadow-2xl hover:-translate-y-1 active:scale-[0.98] transition-all duration-200 overflow-hidden min-h-[250px]"
                >
                  {/* Top Color Accent Strip */}
                  <div className={`h-1.5 w-full ${topBarClass}`} />

                  {/* Top-Right Status Badge */}
                  <div className="absolute top-4 right-4 z-10">
                    {status === "completed" ? (
                      <div className="w-9 h-9 rounded-full bg-green-100 text-green-600 flex items-center justify-center shadow-sm">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                    ) : status === "not_started" ? (
                      <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-300 flex items-center justify-center">
                        <Star className="w-4 h-4" />
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-500 flex items-center justify-center shadow-sm">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="flex-1 flex flex-col items-center justify-between p-5 pt-6 text-center">
                    {/* Thumbnail */}
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center p-2 mb-4 overflow-hidden">
                      <img
                        src={lesson.icon}
                        alt={lesson.title}
                        className="w-[88px] h-[88px] object-contain group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>

                    {/* Title & Status */}
                    <div className="mb-4">
                      <h3 className="text-base font-extrabold text-slate-900 leading-tight">
                        {lesson.title}
                      </h3>
                      {lesson.subtitle && (
                        <p className="text-[11px] font-semibold text-slate-400 mt-0.5 line-clamp-1">
                          {lesson.subtitle}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 mt-1">{statusLabel}</p>
                    </div>

                    {/* Bottom Progress Bar */}
                    <div className="w-full mt-auto">
                      <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                        <span className="text-slate-600">Progress</span>
                        <span className={pctTextClass}>{percentage}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${progressBarClass}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Footer Watermark */}
        <footer className="mt-14 pb-6 text-center">
          <p className="text-slate-300 font-bold text-xl tracking-wider uppercase">
            {app.name}
          </p>
        </footer>
      </div>
    </div>
  );
}
