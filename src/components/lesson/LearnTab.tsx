"use client";

import React, { useState } from "react";
import {
  Volume2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  PartyPopper,
  Mic,
} from "lucide-react";
import { speakWord } from "@/lib/speech";
import type { LessonWord } from "./LessonWorkspaceClient";

interface Props {
  words: LessonWord[];
  learnIndex: number;
  onUpdateLearnIndex: (nextIndex: number) => void;
  onGoToSpeak: () => void;
}

export function LearnTab({
  words,
  learnIndex,
  onUpdateLearnIndex,
  onGoToSpeak,
}: Props) {
  const [currentIdx, setCurrentIdx] = useState<number>(() =>
    words.length > 0 && learnIndex >= words.length
      ? words.length
      : Math.min(learnIndex, Math.max(0, words.length - 1))
  );

  if (words.length === 0) {
    return (
      <div className="text-center py-16 text-slate-500">
        No vocabulary words have been added to this lesson yet.
      </div>
    );
  }

  const isCompleted = currentIdx >= words.length;
  const activeWord = !isCompleted ? words[currentIdx] : null;
  const progressPct = isCompleted
    ? 100
    : Math.round(((currentIdx + 1) / words.length) * 100);

  function handleNext() {
    const nextIdx = currentIdx + 1;
    setCurrentIdx(nextIdx);
    const persisted = Math.max(learnIndex, nextIdx);
    onUpdateLearnIndex(persisted);
  }

  function handlePrev() {
    if (currentIdx > 0) {
      setCurrentIdx(currentIdx - 1);
    }
  }

  function handleSelectWord(idx: number) {
    setCurrentIdx(idx);
    if (idx + 1 > learnIndex) {
      onUpdateLearnIndex(idx + 1);
    }
  }

  function handleRestart() {
    setCurrentIdx(0);
    onUpdateLearnIndex(0);
  }

  if (isCompleted) {
    return (
      <div className="max-w-lg mx-auto my-8 rounded-[2.5rem] bg-white p-10 text-center shadow-xl border border-slate-100 animate-pop-in">
        <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-green-100 text-green-600 flex items-center justify-center">
          <PartyPopper className="w-10 h-10" />
        </div>
        <h2 className="text-3xl font-extrabold text-slate-900">Great Job!</h2>
        <p className="text-slate-500 mt-2 text-base">
          You&apos;ve finished all {words.length} words in this lesson.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setCurrentIdx(0)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-6 rounded-2xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Review Again</span>
          </button>
          <button
            type="button"
            onClick={onGoToSpeak}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-7 rounded-2xl bg-primary hover:bg-green-600 text-white font-bold text-sm shadow-lg shadow-green-500/25 transition-all"
          >
            <Mic className="w-4 h-4" />
            <span>Practice Speaking</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
      {/* Main Flashcard */}
      <div className="rounded-[2.5rem] bg-white shadow-xl border border-slate-100 overflow-hidden">
        <div className="h-2 w-full bg-primary/70" />
        <div className="p-6 sm:p-8">
          {/* Card Header */}
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
                Vocabulary Learning
              </p>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                Word {currentIdx + 1}
              </h2>
            </div>
            <div className="rounded-2xl bg-green-50 border border-green-100 px-4 py-2 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-green-600">
                Progress
              </p>
              <p className="text-base font-extrabold text-green-700">
                {progressPct}%
              </p>
            </div>
          </div>

          {/* Image Stage */}
          {activeWord && (
            <>
              <div className="rounded-[2rem] bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-100 min-h-[260px] sm:min-h-[360px] flex items-center justify-center p-6 mb-7 overflow-hidden">
                <img
                  src={activeWord.image}
                  alt={activeWord.text}
                  className="max-h-[310px] w-auto object-contain rounded-2xl hover:scale-105 transition-transform duration-300"
                />
              </div>

              {/* Word & Phonetic & Speaker */}
              <div className="text-center mb-8">
                <h3 className="text-5xl sm:text-6xl font-black text-slate-900 tracking-tight">
                  {activeWord.text}
                </h3>
                {activeWord.phonetic && (
                  <p className="text-lg italic text-slate-500 mt-2">
                    {activeWord.phonetic}
                  </p>
                )}

                <div className="mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => speakWord(activeWord.text)}
                    aria-label={`Listen to ${activeWord.text}`}
                    className="w-16 h-16 rounded-full bg-green-100 hover:bg-green-200 active:scale-95 text-green-700 flex items-center justify-center shadow-md shadow-green-500/10 transition-all"
                  >
                    <Volume2 className="w-7 h-7" />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Footer Navigation */}
          <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentIdx === 0}
              className="inline-flex items-center gap-1.5 h-11 px-5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-sm transition-all disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="text-xs sm:text-sm font-bold text-slate-400">
              {currentIdx + 1} of {words.length} words
            </span>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 h-11 px-6 rounded-2xl bg-green-500 hover:bg-green-600 text-white font-bold text-sm shadow-md shadow-green-500/20 transition-all active:scale-95"
            >
              <span>{currentIdx === words.length - 1 ? "Finish" : "Next"}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Right Sticky Sidebar */}
      <aside className="rounded-[2rem] bg-white shadow-lg border border-slate-100 p-6 lg:sticky lg:top-6">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-400">
          Lesson Progress
        </p>
        <p className="text-3xl font-black text-slate-900 mt-1">{progressPct}%</p>

        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden mt-3 mb-5">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
          {words.map((w, idx) => {
            const isCurrent = idx === currentIdx;
            const isSeen = idx < learnIndex;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => handleSelectWord(idx)}
                className={`w-full text-left px-4 py-3 rounded-2xl border transition-all flex items-center justify-between gap-2 ${
                  isCurrent
                    ? "bg-green-50 border-green-200 text-green-700 font-bold"
                    : "bg-white border-slate-100 hover:bg-slate-50 text-slate-700 font-semibold"
                }`}
              >
                <div>
                  <div className="text-sm">{w.text}</div>
                  {w.phonetic && (
                    <div className="text-[11px] text-slate-400 italic">
                      {w.phonetic}
                    </div>
                  )}
                </div>
                {isSeen && (
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleRestart}
          className="mt-5 w-full h-11 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-sm inline-flex items-center justify-center gap-2 transition-all"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Restart Lesson</span>
        </button>
      </aside>
    </div>
  );
}
