"use client";

import React, { useState, useCallback } from "react";
import Link from "next/link";
import {
  Home,
  Sparkles,
  User,
  BookOpen,
  Mic,
  Gamepad2,
  Link2,
} from "lucide-react";
import { LearnTab } from "./LearnTab";
import { SpeakTab } from "./SpeakTab";
import { BasicPracticeTab } from "./BasicPracticeTab";
import { ExtraPracticeTab } from "./ExtraPracticeTab";

export interface LessonWord {
  id: string;
  text: string;
  phonetic: string;
  image: string;
}

export interface LessonExternalLink {
  id: string;
  label: string;
  url: string;
}

export interface LessonProgressState {
  learnIndex: number;
  p2Stars: Record<string, number>;
  p2Scores: Record<string, number>;
  p3Score: number;
  p3Correct: number;
  p3Completed: boolean;
  p4LinksCount: number;
  p4OpenedIds: string[];
}

interface Props {
  lesson: {
    id: string;
    title: string;
    subtitle: string;
    appSlug: string;
    appName: string;
    words: LessonWord[];
    externalLinks: LessonExternalLink[];
  };
  user: { displayName: string };
  initialProgress: LessonProgressState;
}

type ModeTab = "learn" | "speak" | "practice" | "extra";

export function LessonWorkspaceClient({ lesson, user, initialProgress }: Props) {
  const [activeTab, setActiveTab] = useState<ModeTab>("learn");
  const [progress, setProgress] = useState<LessonProgressState>(initialProgress);

  const saveProgress = useCallback(
    async (patch: Record<string, unknown>) => {
      try {
        const res = await fetch(`/api/progress/${lesson.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.userProgress) {
            setProgress(data.userProgress);
          }
        }
      } catch (err) {
        console.error("Failed to save progress:", err);
      }
    },
    [lesson.id]
  );

  const tabs: {
    id: ModeTab;
    label: string;
    icon: React.ReactNode;
    activeClass: string;
    iconBgActive: string;
  }[] = [
    {
      id: "learn",
      label: "Learn",
      icon: <BookOpen className="w-5 h-5" />,
      activeClass:
        "bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-xl shadow-blue-500/25 border-transparent",
      iconBgActive: "bg-white/20 text-white",
    },
    {
      id: "speak",
      label: "Speak",
      icon: <Mic className="w-5 h-5" />,
      activeClass:
        "bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-xl shadow-emerald-500/25 border-transparent",
      iconBgActive: "bg-white/20 text-white",
    },
    {
      id: "practice",
      label: "Basic Practice",
      icon: <Gamepad2 className="w-5 h-5" />,
      activeClass:
        "bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-xl shadow-orange-500/25 border-transparent",
      iconBgActive: "bg-white/20 text-white",
    },
    {
      id: "extra",
      label: "Extra Practice",
      icon: <Link2 className="w-5 h-5" />,
      activeClass:
        "bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-xl shadow-purple-500/25 border-transparent",
      iconBgActive: "bg-white/20 text-white",
    },
  ];

  return (
    <div className="min-h-screen relative overflow-x-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50 pb-16">
      {/* Decorative Ambient Orbs */}
      <div className="pointer-events-none fixed -top-24 -right-24 w-96 h-96 rounded-full bg-blue-200/30 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-24 -left-24 w-96 h-96 rounded-full bg-violet-200/30 blur-3xl" />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-4 mb-7">
          <div className="flex items-center gap-4">
            <Link
              href={`/${lesson.appSlug}`}
              aria-label="Back to Classroom"
              className="w-14 h-14 rounded-2xl bg-white border border-slate-200 shadow-md hover:shadow-lg hover:-translate-y-0.5 flex items-center justify-center text-green-600 transition-all shrink-0"
            >
              <Home className="w-6 h-6" />
            </Link>
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Interactive Lesson</span>
              </div>
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {lesson.title}
                </h1>
                {lesson.subtitle && (
                  <span className="text-sm font-semibold text-slate-500">
                    — {lesson.subtitle}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="hidden sm:inline-flex items-center gap-2 rounded-2xl px-4 py-2 bg-white border border-slate-200 shadow-sm text-sm font-semibold text-slate-700">
            <User className="w-4 h-4 text-green-600" />
            <span>Hi, {user.displayName}</span>
          </div>
        </header>

        {/* 4 Activity Mode Tabs */}
        <nav
          aria-label="Lesson Activities"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-7"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-2.5 py-5 px-4 rounded-3xl border transition-all duration-200 active:scale-[0.98] ${
                  isActive
                    ? tab.activeClass
                    : "bg-white border-slate-200/80 text-slate-700 shadow-sm hover:shadow-md hover:-translate-y-0.5"
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                    isActive
                      ? tab.iconBgActive
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab.icon}
                </div>
                <span className="font-bold text-sm sm:text-base">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Main Frosted Content Container */}
        <section className="rounded-[2.5rem] sm:rounded-[3rem] border border-white/70 bg-white/75 backdrop-blur-xl shadow-[0_10px_60px_rgba(0,0,0,0.08)] p-4 sm:p-8">
          {activeTab === "learn" && (
            <LearnTab
              words={lesson.words}
              learnIndex={progress.learnIndex}
              onUpdateLearnIndex={(nextIndex) => {
                setProgress((prev) => ({ ...prev, learnIndex: nextIndex }));
                saveProgress({ learnIndex: nextIndex });
              }}
              onGoToSpeak={() => setActiveTab("speak")}
            />
          )}

          {activeTab === "speak" && (
            <SpeakTab
              words={lesson.words}
              p2Stars={progress.p2Stars}
              p2Scores={progress.p2Scores}
              onSaveWordSpeak={(wordId, stars, score) => {
                setProgress((prev) => ({
                  ...prev,
                  p2Stars: {
                    ...prev.p2Stars,
                    [wordId]: Math.max(prev.p2Stars[wordId] ?? 0, stars),
                  },
                  p2Scores: {
                    ...prev.p2Scores,
                    [wordId]: Math.max(prev.p2Scores[wordId] ?? 0, score),
                  },
                }));
                saveProgress({
                  p2Stars: { [wordId]: stars },
                  p2Scores: { [wordId]: score },
                });
              }}
              onResetSpeak={() => {
                setProgress((prev) => ({ ...prev, p2Stars: {}, p2Scores: {} }));
                saveProgress({ resetSpeak: true });
              }}
            />
          )}

          {activeTab === "practice" && (
            <BasicPracticeTab
              words={lesson.words}
              p3Score={progress.p3Score}
              p3Correct={progress.p3Correct}
              p3Completed={progress.p3Completed}
              onFinishQuiz={(scorePct, correctCount) => {
                setProgress((prev) => ({
                  ...prev,
                  p3Score: Math.max(prev.p3Score, scorePct),
                  p3Correct: Math.max(prev.p3Correct, correctCount),
                  p3Completed: true,
                }));
                saveProgress({
                  p3Score: scorePct,
                  p3Correct: correctCount,
                  p3Completed: true,
                });
              }}
              onResetQuiz={() => {
                setProgress((prev) => ({
                  ...prev,
                  p3Score: 0,
                  p3Correct: 0,
                  p3Completed: false,
                }));
                saveProgress({ resetQuiz: true });
              }}
            />
          )}

          {activeTab === "extra" && (
            <ExtraPracticeTab
              externalLinks={lesson.externalLinks}
              openedIds={progress.p4OpenedIds}
              onOpenLink={(linkId) => {
                setProgress((prev) => {
                  const nextOpened = prev.p4OpenedIds.includes(linkId)
                    ? prev.p4OpenedIds
                    : [...prev.p4OpenedIds, linkId];
                  return {
                    ...prev,
                    p4OpenedIds: nextOpened,
                    p4LinksCount: nextOpened.length,
                  };
                });
                saveProgress({ openedLinkId: linkId });
              }}
            />
          )}
        </section>
      </div>
    </div>
  );
}
