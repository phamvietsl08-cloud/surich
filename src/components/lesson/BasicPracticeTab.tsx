"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Trophy,
  RotateCcw,
  Volume2,
  ArrowRight,
} from "lucide-react";
import { speakWord } from "@/lib/speech";
import type { LessonWord } from "./LessonWorkspaceClient";

interface Props {
  words: LessonWord[];
  p3Score: number;
  p3Correct: number;
  p3Completed: boolean;
  onFinishQuiz: (scorePct: number, correctCount: number) => void;
  onResetQuiz: () => void;
}

const FALLBACK_DISTRACTORS = [
  "Apple",
  "Star",
  "Bird",
  "Book",
  "Sun",
  "Car",
  "Ball",
  "Tree",
];

function buildOptions(words: LessonWord[], targetIdx: number): string[] {
  const target = words[targetIdx].text;
  const pool = words
    .filter((_, i) => i !== targetIdx)
    .map((w) => w.text);

  for (const fallback of FALLBACK_DISTRACTORS) {
    if (pool.length >= 3) break;
    if (fallback.toLowerCase() !== target.toLowerCase() && !pool.includes(fallback)) {
      pool.push(fallback);
    }
  }

  // Deterministic rotation based on index so SSR/hydration stays identical
  const picked: string[] = [];
  for (let i = 0; i < Math.min(3, pool.length); i++) {
    picked.push(pool[(targetIdx * 2 + i) % pool.length]);
  }
  const all = [target, ...picked];
  // Deterministic shuffle
  return all.sort((a, b) => {
    const ha = (a.charCodeAt(0) + targetIdx * 7) % 13;
    const hb = (b.charCodeAt(0) + targetIdx * 7) % 13;
    return ha - hb;
  });
}

export function BasicPracticeTab({
  words,
  p3Score,
  p3Correct,
  p3Completed,
  onFinishQuiz,
  onResetQuiz,
}: Props) {
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<Record<number, boolean>>({});
  const [finished, setFinished] = useState(p3Completed && words.length > 0);
  const [finalScore, setFinalScore] = useState({
    correct: p3Correct,
    pct: p3Score,
  });

  const optionsByQuestion = useMemo(
    () => words.map((_, i) => buildOptions(words, i)),
    [words]
  );

  if (words.length === 0) {
    return (
      <div className="text-center py-16 text-slate-500">
        No quiz questions available for this lesson yet.
      </div>
    );
  }

  const currentWord = words[questionIdx];
  const options = optionsByQuestion[questionIdx] || [];
  const answeredCount = Object.keys(results).length;
  const correctSoFar = Object.values(results).filter(Boolean).length;
  const accuracy =
    answeredCount > 0 ? Math.round((correctSoFar / answeredCount) * 100) : 0;
  const progressPct = Math.round(((questionIdx + 1) / words.length) * 100);

  function handleCheck() {
    if (!selected || checked) return;
    const isCorrect =
      selected.toLowerCase() === currentWord.text.toLowerCase();
    setChecked(true);
    setResults((prev) => ({ ...prev, [questionIdx]: isCorrect }));
    speakWord(currentWord.text);
  }

  function handleNextQuestion() {
    if (questionIdx < words.length - 1) {
      setQuestionIdx(questionIdx + 1);
      setSelected(null);
      setChecked(false);
    } else {
      const totalCorrect = Object.values(results).filter(Boolean).length;
      const pct = Math.round((totalCorrect / words.length) * 100);
      setFinalScore({ correct: totalCorrect, pct });
      setFinished(true);
      onFinishQuiz(pct, totalCorrect);
    }
  }

  function handleRestart() {
    setQuestionIdx(0);
    setSelected(null);
    setChecked(false);
    setResults({});
    setFinished(false);
    setFinalScore({ correct: 0, pct: 0 });
    onResetQuiz();
  }

  if (finished) {
    return (
      <div className="max-w-lg mx-auto my-6 rounded-[3rem] bg-white p-10 text-center shadow-xl border border-slate-100 animate-pop-in">
        <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-amber-100 text-amber-500 flex items-center justify-center shadow-inner">
          <Trophy className="w-10 h-10" />
        </div>
        <h2 className="text-3xl font-black text-slate-900">
          Practice Complete!
        </h2>
        <p className="text-slate-500 mt-1.5 text-base">
          You reviewed all {words.length} words.
        </p>

        <div className="grid grid-cols-2 gap-4 my-8">
          <div className="rounded-3xl bg-blue-50 border border-blue-100 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-500">
              Score
            </p>
            <p className="text-3xl font-black text-blue-700 mt-1">
              {finalScore.correct}/{words.length}
            </p>
          </div>
          <div className="rounded-3xl bg-emerald-50 border border-emerald-100 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-500">
              Accuracy
            </p>
            <p className="text-3xl font-black text-emerald-700 mt-1">
              {finalScore.pct}%
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex items-center justify-center gap-2 h-13 px-9 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 active:translate-y-0.5 text-white font-extrabold text-base shadow-[0_6px_0_0_#1d4ed8] transition-all"
        >
          <RotateCcw className="w-5 h-5" />
          <span>Restart</span>
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
      {/* Main Quiz Card */}
      <div className="rounded-[2.5rem] bg-white shadow-xl border border-slate-100 overflow-hidden">
        <div className="h-2 w-full bg-green-400" />
        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
                Vocabulary Practice
              </p>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                Choose The Correct Word
              </h2>
            </div>

            <div className="rounded-2xl bg-green-50 border border-green-100 px-4 py-2 text-right shrink-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-green-600">
                Question
              </p>
              <p className="text-base font-extrabold text-green-700">
                {questionIdx + 1} / {words.length}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden mb-7">
            <div
              className="h-full rounded-full bg-green-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Prompt Image */}
          <div className="flex flex-col items-center mb-7">
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-[2rem] bg-slate-50 border border-slate-100 shadow-inner flex items-center justify-center p-4">
              <img
                src={currentWord.image}
                alt="Guess the word"
                className="max-h-full max-w-full object-contain rounded-2xl"
              />
              <button
                type="button"
                onClick={() => speakWord(currentWord.text)}
                title="Hear a hint"
                className="absolute bottom-3 right-3 w-10 h-10 rounded-xl bg-white/90 hover:bg-white border border-slate-200 text-slate-600 shadow-sm flex items-center justify-center transition-all"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* 2x2 Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-7">
            {options.map((opt) => {
              const isSelected = selected === opt;
              const isRight =
                opt.toLowerCase() === currentWord.text.toLowerCase();

              let btnClass =
                "bg-white border-slate-200 text-slate-800 hover:border-orange-300 hover:bg-orange-50/40";

              if (checked) {
                if (isRight) {
                  btnClass =
                    "bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20";
                } else if (isSelected && !isRight) {
                  btnClass =
                    "bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-500/20";
                } else {
                  btnClass = "bg-slate-50 border-slate-100 text-slate-400 opacity-70";
                }
              } else if (isSelected) {
                btnClass =
                  "bg-orange-50 border-orange-500 text-orange-800 ring-2 ring-orange-500/20 shadow-md";
              }

              return (
                <div
                  key={opt}
                  className={`min-h-[72px] rounded-2xl border-2 flex items-center gap-2 pr-3 transition-all ${btnClass}`}
                >
                  <button
                    type="button"
                    disabled={checked}
                    onClick={() => setSelected(opt)}
                    className="flex-1 min-h-[68px] pl-5 py-4 text-left font-black uppercase tracking-wide text-lg flex items-center justify-between gap-2 active:scale-[0.99] disabled:cursor-default"
                  >
                    <span>{opt}</span>
                    {checked && isRight && (
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                    )}
                    {checked && isSelected && !isRight && (
                      <XCircle className="w-6 h-6 text-rose-500 shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => speakWord(opt)}
                    title={`Listen to ${opt}`}
                    aria-label={`Listen to ${opt}`}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all active:scale-95 ${
                      checked && isRight
                        ? "bg-emerald-100 hover:bg-emerald-200 text-emerald-700"
                        : checked && isSelected && !isRight
                          ? "bg-rose-100 hover:bg-rose-200 text-rose-600"
                          : isSelected
                            ? "bg-orange-100 hover:bg-orange-200 text-orange-700"
                            : "bg-slate-100 hover:bg-orange-100 text-slate-600 hover:text-orange-600"
                    }`}
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Action Footer */}
          <div className="flex justify-end">
            {!checked ? (
              <button
                type="button"
                disabled={!selected}
                onClick={handleCheck}
                className="w-full sm:w-auto h-12 px-8 rounded-2xl bg-primary hover:bg-green-600 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-sm shadow-lg shadow-green-500/20 disabled:shadow-none transition-all"
              >
                Check Answer
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextQuestion}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-8 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-sm shadow-lg shadow-orange-500/25 transition-all"
              >
                <span>
                  {questionIdx === words.length - 1
                    ? "See Results"
                    : "Next Question"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Right Sidebar */}
      <aside className="rounded-[2rem] bg-white shadow-lg border border-slate-100 p-6 lg:sticky lg:top-6">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-400">
          Current Score
        </p>
        <p className="text-4xl font-black text-slate-900 mt-1">{correctSoFar}</p>

        <div className="mt-4 mb-5 rounded-2xl bg-slate-50 border border-slate-100 px-4 py-3 flex items-center justify-between">
          <span className="text-sm font-bold text-slate-600">Accuracy</span>
          <span className="text-base font-extrabold text-green-600">
            {accuracy}%
          </span>
        </div>

        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
          {words.map((w, idx) => {
            const isCurrent = idx === questionIdx;
            const res = results[idx];
            return (
              <div
                key={w.id}
                className={`px-4 py-3 rounded-2xl border flex items-center justify-between ${
                  isCurrent
                    ? "bg-green-50 border-green-200"
                    : "bg-white border-slate-100"
                }`}
              >
                <div>
                  <div
                    className={`text-sm font-bold ${
                      isCurrent ? "text-green-700" : "text-slate-700"
                    }`}
                  >
                    Question {idx + 1}
                  </div>
                  <div className="text-xs text-slate-400">
                    {typeof res === "boolean" ? w.text : "Waiting..."}
                  </div>
                </div>
                {res === true && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                )}
                {res === false && (
                  <XCircle className="w-5 h-5 text-rose-500" />
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleRestart}
          className="mt-5 w-full h-11 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-sm inline-flex items-center justify-center gap-2 transition-all"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Restart Quiz</span>
        </button>
      </aside>
    </div>
  );
}
