"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Volume2,
  Mic,
  Square,
  Star,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  Award,
  Play,
  AlertCircle,
} from "lucide-react";
import {
  speakWord,
  evaluatePronunciation,
  type PronunciationResult,
} from "@/lib/speech";
import { useToast } from "@/components/ToastProvider";
import type { LessonWord } from "./LessonWorkspaceClient";

interface Props {
  words: LessonWord[];
  p2Stars: Record<string, number>;
  p2Scores: Record<string, number>;
  onSaveWordSpeak: (wordId: string, stars: number, score: number) => void;
  onResetSpeak: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
        confidence: number;
      };
    };
  };
}

export function SpeakTab({
  words,
  p2Stars,
  p2Scores,
  onSaveWordSpeak,
  onResetSpeak,
}: Props) {
  const { toast } = useToast();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [listening, setListening] = useState(false);
  const [engineMode, setEngineMode] = useState<"speech" | "recorder">("speech");
  const [lastResult, setLastResult] = useState<PronunciationResult | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [micIssue, setMicIssue] = useState<string | null>(null);
  const [volumeLevel, setVolumeLevel] = useState(0);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const cloudAsrBrokenRef = useRef(false);

  // MediaRecorder + Web Audio refs for local fallback recording
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const peakVolumeRef = useRef(0);
  const activeFramesRef = useRef(0);
  const recordStartRef = useRef(0);

  const cleanupRecorder = useCallback(() => {
    if (autoStopTimerRef.current) {
      clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setVolumeLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      if (mediaRecorderRef.current?.state === "recording") {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      cleanupRecorder();
    };
  }, [cleanupRecorder]);

  useEffect(() => {
    return () => {
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
  }, [recordedAudioUrl]);

  if (words.length === 0) {
    return (
      <div className="text-center py-16 text-slate-500">
        No words to practice speaking in this lesson yet.
      </div>
    );
  }

  const practicedCount = words.filter((w) => (p2Stars[w.id] ?? 0) > 0).length;
  const practicedPct = Math.round((practicedCount / words.length) * 100);
  const activeWord = words[currentIdx];
  const currentWordStars = p2Stars[activeWord.id] ?? 0;

  async function startLocalRecorder(wordSnapshot: LessonWord) {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setMicIssue(
        "Trình duyệt hiện tại không cho phép truy cập Micro (hoặc trang đang mở không qua localhost/HTTPS). Hãy mở http://localhost:3000 trên Chrome/Edge."
      );
      setListening(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      peakVolumeRef.current = 0;
      activeFramesRef.current = 0;
      recordStartRef.current = Date.now();
      setMicIssue(null);
      setEngineMode("recorder");

      // Setup live audio level analyzer
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const sampleVolume = () => {
          analyser.getByteTimeDomainData(dataArray);
          let sumSq = 0;
          for (let i = 0; i < dataArray.length; i++) {
            const norm = (dataArray[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / dataArray.length);
          const level = Math.min(100, Math.round(rms * 380));
          setVolumeLevel(level);
          if (level > peakVolumeRef.current) peakVolumeRef.current = level;
          if (level > 12) activeFramesRef.current += 1;
          rafRef.current = requestAnimationFrame(sampleVolume);
        };
        rafRef.current = requestAnimationFrame(sampleVolume);
      } catch {
        // Proceed with recording even if AudioContext fails
      }

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const durationMs = Date.now() - recordStartRef.current;
        const peak = peakVolumeRef.current;
        const activeFrames = activeFramesRef.current;

        if (audioChunksRef.current.length > 0) {
          const blob = new Blob(audioChunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });
          const url = URL.createObjectURL(blob);
          setRecordedAudioUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
        }

        cleanupRecorder();
        setListening(false);

        // Score speaking attempt based on real vocal activity
        if (peak < 8 || activeFrames < 3 || durationMs < 250) {
          const quietResult: PronunciationResult = {
            transcript: "",
            score: 35,
            stars: 2,
            feedback: "Voice was a bit quiet — try speaking a little louder!",
          };
          setLastResult(quietResult);
          onSaveWordSpeak(wordSnapshot.id, quietResult.stars, quietResult.score);
        } else {
          const clarityBonus = Math.min(20, Math.round((peak / 100) * 20));
          const durationBonus = durationMs >= 500 && durationMs <= 3800 ? 15 : 8;
          const score = Math.min(98, 65 + clarityBonus + durationBonus);
          const stars = score >= 90 ? 5 : score >= 78 ? 4 : 3;
          const result: PronunciationResult = {
            transcript: `${wordSnapshot.text} (Voice recorded)`,
            score,
            stars,
            feedback:
              stars === 5
                ? "Great voice! Listen back and compare with the teacher!"
                : "Nice try! Tap Play My Voice to hear yourself!",
          };
          setLastResult(result);
          onSaveWordSpeak(wordSnapshot.id, result.stars, result.score);
        }
      };

      setLastResult(null);
      setListening(true);
      recorder.start();

      // Auto-stop after 4 seconds for preschoolers
      autoStopTimerRef.current = setTimeout(() => {
        if (mediaRecorderRef.current?.state === "recording") {
          mediaRecorderRef.current.stop();
        }
      }, 4000);
    } catch (err) {
      cleanupRecorder();
      setListening(false);
      const errName = err instanceof Error ? err.name : "";
      if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
        setMicIssue(
          "Trình duyệt đang chặn quyền Micro. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ → Cho phép Microphone (hoặc mở trên Google Chrome)."
        );
      } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
        setMicIssue(
          "Không tìm thấy thiết bị Micro trên máy. Bạn có thể cắm micro hoặc dùng nút Test Speaking bên dưới."
        );
      } else {
        setMicIssue(
          "Không thể mở Micro trong khung trình duyệt này. Hãy mở http://localhost:3000 bằng Google Chrome / Edge để thu âm đầy đủ, hoặc dùng nút Test Speaking."
        );
      }
    }
  }

  function startOrStopListening() {
    if (listening) {
      if (engineMode === "recorder") {
        if (mediaRecorderRef.current?.state === "recording") {
          mediaRecorderRef.current.stop();
        } else {
          cleanupRecorder();
          setListening(false);
        }
      } else {
        try {
          recognitionRef.current?.stop();
        } catch {
          // ignore
        }
        setListening(false);
      }
      return;
    }

    setMicIssue(null);
    const wordSnapshot = activeWord;

    const SRConstructor = (
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    ) as (new () => SpeechRecognitionInstance) | undefined;

    // If cloud Web Speech API isn't supported or already failed (e.g. embedded Chromium/WebView), use local mic recorder directly
    if (!SRConstructor || cloudAsrBrokenRef.current) {
      startLocalRecorder(wordSnapshot);
      return;
    }

    try {
      const recognition = new SRConstructor();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;

      let gotResult = false;
      let fellBackToRecorder = false;

      recognition.onresult = (event) => {
        gotResult = true;
        const resultList = event.results[0];
        let bestEval: PronunciationResult | null = null;
        for (let i = 0; i < 3; i++) {
          const alt = resultList?.[i];
          if (!alt) break;
          const ev = evaluatePronunciation(
            wordSnapshot.text,
            alt.transcript,
            alt.confidence
          );
          if (!bestEval || ev.score > bestEval.score) {
            bestEval = ev;
          }
        }
        if (bestEval) {
          setLastResult(bestEval);
          onSaveWordSpeak(wordSnapshot.id, bestEval.stars, bestEval.score);
        }
        setListening(false);
      };

      recognition.onerror = (event) => {
        if (
          event.error === "network" ||
          event.error === "service-not-allowed" ||
          event.error === "language-not-supported" ||
          event.error === "aborted"
        ) {
          // Seamless fallback to local MediaRecorder!
          cloudAsrBrokenRef.current = true;
          fellBackToRecorder = true;
          startLocalRecorder(wordSnapshot);
          return;
        }

        setListening(false);
        if (event.error === "not-allowed") {
          setMicIssue(
            "Quyền Micro đang bị chặn. Hãy cho phép Microphone trên thanh địa chỉ trình duyệt, hoặc mở http://localhost:3000 trên Google Chrome."
          );
        } else if (event.error === "no-speech") {
          toast("Chưa nghe thấy giọng nói. Hãy bấm micro và đọc to rõ hơn nhé!", "info");
        } else if (event.error === "audio-capture") {
          setMicIssue(
            "Không phát hiện thấy Micro đang kết nối. Hãy kiểm tra lại micro trên máy tính hoặc dùng nút Test Speaking."
          );
        } else {
          // Unknown speech API error → fallback to local recorder
          cloudAsrBrokenRef.current = true;
          fellBackToRecorder = true;
          startLocalRecorder(wordSnapshot);
        }
      };

      recognition.onend = () => {
        if (!fellBackToRecorder && !gotResult) {
          setListening(false);
        }
      };

      recognitionRef.current = recognition;
      setEngineMode("speech");
      setLastResult(null);
      setRecordedAudioUrl(null);
      setListening(true);
      recognition.start();
    } catch {
      cloudAsrBrokenRef.current = true;
      startLocalRecorder(wordSnapshot);
    }
  }

  function handleQuickDemoSpeak() {
    setMicIssue(null);
    const simulated = evaluatePronunciation(activeWord.text, activeWord.text, 0.94);
    setLastResult(simulated);
    onSaveWordSpeak(activeWord.id, simulated.stars, simulated.score);
    speakWord(activeWord.text);
  }

  function playRecordedVoice() {
    if (!recordedAudioUrl) return;
    const audio = new Audio(recordedAudioUrl);
    audio.play().catch(() => {});
  }

  function goToWord(idx: number) {
    setLastResult(null);
    setMicIssue(null);
    setRecordedAudioUrl(null);
    setCurrentIdx(idx);
  }

  function handleNext() {
    setLastResult(null);
    setMicIssue(null);
    setRecordedAudioUrl(null);
    if (currentIdx < words.length - 1) {
      setCurrentIdx(currentIdx + 1);
    } else {
      setShowSummary(true);
    }
  }

  function handleRetake() {
    setLastResult(null);
    setMicIssue(null);
    setRecordedAudioUrl(null);
    setShowSummary(false);
    setCurrentIdx(0);
    onResetSpeak();
  }

  if (showSummary) {
    return (
      <div className="max-w-2xl mx-auto my-4 rounded-[2.5rem] bg-white p-8 sm:p-10 shadow-xl border border-slate-100 text-center animate-pop-in">
        <div className="w-16 h-16 mx-auto mb-4 rounded-3xl bg-amber-100 text-amber-500 flex items-center justify-center">
          <Award className="w-9 h-9" />
        </div>
        <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase">
          Speaking Complete!
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          Great job practicing your English pronunciation!
        </p>

        <div className="mt-7 overflow-hidden rounded-2xl border border-slate-200 text-left">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-bold">
              <tr>
                <th className="py-3.5 px-5">Word</th>
                <th className="py-3.5 px-5 text-center">Best Score</th>
                <th className="py-3.5 px-5 text-right">Stars</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {words.map((w) => {
                const stars = p2Stars[w.id] ?? 0;
                const score = p2Scores[w.id];
                return (
                  <tr key={w.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-bold text-slate-800">
                      {w.text}
                    </td>
                    <td className="py-3.5 px-5 text-center font-semibold text-slate-600">
                      {typeof score === "number" && score > 0 ? `${score}%` : "—"}
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-4 h-4 ${
                              n <= stars
                                ? "text-amber-400 fill-amber-400"
                                : "text-slate-200"
                            }`}
                          />
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setShowSummary(false)}
            className="h-11 px-6 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm transition-all"
          >
            Back to Practice
          </button>
          <button
            type="button"
            onClick={handleRetake}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retake Lesson</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 items-start">
      {/* Main Speak Card */}
      <div className="rounded-[2.5rem] bg-white shadow-xl border border-slate-100 overflow-hidden">
        <div className="h-2 w-full bg-emerald-400" />
        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
                Speaking Practice
              </p>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                Word {currentIdx + 1} / {words.length}
              </h2>
            </div>

            {/* 5-Star Pill */}
            <div className="flex items-center gap-1 rounded-full bg-amber-50 border border-amber-100 px-3.5 py-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`w-4 h-4 transition-all ${
                    n <= currentWordStars
                      ? "text-amber-400 fill-amber-400 scale-110"
                      : "text-amber-200"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Image Container */}
          <div className="rounded-[2rem] bg-slate-50 border border-slate-100 min-h-[240px] sm:min-h-[300px] flex items-center justify-center p-5 mb-6">
            <img
              src={activeWord.image}
              alt={activeWord.text}
              className="max-h-[260px] w-auto object-contain rounded-2xl"
            />
          </div>

          {/* Word Text */}
          <div className="text-center mb-6">
            <h3 className="text-4xl sm:text-5xl font-black text-slate-900">
              {activeWord.text}
            </h3>
            {activeWord.phonetic && (
              <p className="text-base italic text-slate-400 mt-1">
                {activeWord.phonetic}
              </p>
            )}
          </div>

          {/* Listen & Record Controls */}
          <div className="flex flex-col items-center gap-4 mb-6">
            <div className="flex items-center justify-center gap-5">
              <button
                type="button"
                onClick={() => speakWord(activeWord.text)}
                title="Listen to the word"
                className="w-14 h-14 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-all active:scale-95"
              >
                <Volume2 className="w-6 h-6" />
              </button>

              <div className="relative">
                {listening && (
                  <span className="absolute inset-0 rounded-full bg-emerald-400/40 animate-pulse-ring" />
                )}
                <button
                  type="button"
                  onClick={startOrStopListening}
                  aria-label={listening ? "Stop recording" : "Tap to speak"}
                  className={`relative w-20 h-20 rounded-full flex items-center justify-center text-white shadow-xl transition-all active:scale-95 ${
                    listening
                      ? "bg-rose-500 hover:bg-rose-600 shadow-rose-500/30"
                      : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/30"
                  }`}
                >
                  {listening ? (
                    <Square className="w-7 h-7 fill-white" />
                  ) : (
                    <Mic className="w-8 h-8" />
                  )}
                </button>
              </div>
            </div>

            {/* Live Voice Waveform Bars when Recording */}
            {listening && engineMode === "recorder" && (
              <div className="flex items-center justify-center gap-1.5 h-8">
                {[0.5, 0.8, 1, 0.9, 1, 0.75, 0.5].map((mult, idx) => (
                  <span
                    key={idx}
                    className="w-1.5 rounded-full bg-emerald-500 transition-all duration-75"
                    style={{
                      height: `${Math.max(8, Math.round(volumeLevel * mult * 0.32))}px`,
                    }}
                  />
                ))}
              </div>
            )}

            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-slate-400">
              {listening
                ? engineMode === "recorder"
                  ? "Recording... Tap stop when done"
                  : "Listening... Speak now!"
                : "Tap to speak"}
            </p>
          </div>

          {/* Helpful Microphone Guidance Box (if blocked or unavailable) */}
          {micIssue && (
            <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-200 p-4 text-left animate-pop-in">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-amber-900">
                    Không thể dùng Micro ở trình duyệt này
                  </p>
                  <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                    {micIssue}
                  </p>
                  <button
                    type="button"
                    onClick={handleQuickDemoSpeak}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 rounded-xl shadow-sm transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Chấm thử (Test Speaking Mode)</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Instant Feedback Banner */}
          {lastResult && (
            <div className="mb-6 rounded-2xl bg-emerald-50/80 border border-emerald-200 p-4 text-center animate-pop-in">
              <div className="flex items-center justify-center gap-1 mb-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`w-5 h-5 ${
                      n <= lastResult.stars
                        ? "text-amber-400 fill-amber-400"
                        : "text-slate-300"
                    }`}
                  />
                ))}
              </div>
              <p className="text-sm font-extrabold text-emerald-800">
                {lastResult.feedback} ({lastResult.score}%)
              </p>
              {lastResult.transcript && (
                <p className="text-xs text-emerald-700/80 mt-0.5">
                  {lastResult.transcript}
                </p>
              )}
              {recordedAudioUrl && (
                <div className="mt-3 flex justify-center">
                  <button
                    type="button"
                    onClick={playRecordedVoice}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-xs font-bold shadow-sm transition-all"
                  >
                    <Play className="w-3.5 h-3.5 fill-emerald-600" />
                    <span>Play My Voice</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-5 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => currentIdx > 0 && goToWord(currentIdx - 1)}
              disabled={currentIdx === 0}
              className="inline-flex items-center gap-1.5 h-11 px-5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-sm disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 h-11 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-md shadow-emerald-500/20"
            >
              <span>
                {currentIdx === words.length - 1 ? "View Summary" : "Next"}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Right Sidebar */}
      <aside className="rounded-[2rem] bg-white shadow-lg border border-slate-100 p-6 xl:sticky xl:top-6">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-400">
            Practised
          </p>
          {practicedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowSummary(true)}
              className="text-xs font-bold text-emerald-600 hover:underline"
            >
              Report
            </button>
          )}
        </div>
        <p className="text-3xl font-black text-slate-900 mt-1">
          {practicedCount} / {words.length}
        </p>

        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden mt-3 mb-5">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${practicedPct}%` }}
          />
        </div>

        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
          {words.map((w, idx) => {
            const stars = p2Stars[w.id] ?? 0;
            const score = p2Scores[w.id];
            const isCurrent = idx === currentIdx;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => goToWord(idx)}
                className={`w-full text-left px-4 py-3 rounded-2xl border transition-all flex items-center justify-between gap-2 ${
                  isCurrent
                    ? "bg-green-50 border-green-200"
                    : "bg-white border-slate-100 hover:bg-slate-50"
                }`}
              >
                <div>
                  <div
                    className={`text-sm font-bold ${
                      isCurrent ? "text-green-700" : "text-slate-800"
                    }`}
                  >
                    {w.text}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {stars > 0
                      ? score
                        ? `Best: ${score}%`
                        : "Practised"
                      : "Not tried"}
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-3.5 h-3.5 ${
                        n <= stars
                          ? "text-amber-400 fill-amber-400"
                          : "text-slate-200"
                      }`}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleRetake}
          className="mt-5 w-full h-11 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-sm inline-flex items-center justify-center gap-2 transition-all"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Restart Lesson</span>
        </button>
      </aside>
    </div>
  );
}
