export interface LessonProgressInput {
  learnIndex: number;
  p2Stars: Record<string, number>;
  p3Score: number;
  p4LinksCount: number;
}

export interface LessonProgressSummary {
  percentage: number;
  status: "not_started" | "in_progress_low" | "in_progress_high" | "completed";
  statusLabel: "Not Started" | "In Progress" | "Completed";
  learnPct: number;
  speakPct: number;
  practicePct: number;
  extraPct: number;
}

export function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function computeLessonProgress(
  progress: LessonProgressInput | null | undefined,
  totalWords: number,
  totalLinks: number
): LessonProgressSummary {
  if (!progress || totalWords === 0) {
    return {
      percentage: 0,
      status: "not_started",
      statusLabel: "Not Started",
      learnPct: 0,
      speakPct: 0,
      practicePct: 0,
      extraPct: 0,
    };
  }

  const learnRatio = Math.min(Math.max(progress.learnIndex, 0) / totalWords, 1);

  const spokenWordsCount = Object.values(progress.p2Stars).filter(
    (stars) => typeof stars === "number" && stars > 0
  ).length;
  const speakRatio = Math.min(spokenWordsCount / totalWords, 1);

  const practiceRatio = Math.min(Math.max(progress.p3Score, 0) / 100, 1);

  const hasLinks = totalLinks > 0;
  const extraRatio = hasLinks
    ? Math.min(Math.max(progress.p4LinksCount, 0) / totalLinks, 1)
    : 1;

  const percentage = hasLinks
    ? Math.round(
        (learnRatio * 0.25 +
          speakRatio * 0.25 +
          practiceRatio * 0.25 +
          extraRatio * 0.25) *
          100
      )
    : Math.round(
        ((learnRatio + speakRatio + practiceRatio) / 3) * 100
      );

  let status: LessonProgressSummary["status"] = "not_started";
  let statusLabel: LessonProgressSummary["statusLabel"] = "Not Started";

  if (percentage >= 100) {
    status = "completed";
    statusLabel = "Completed";
  } else if (percentage >= 50) {
    status = "in_progress_high";
    statusLabel = "In Progress";
  } else if (percentage > 0) {
    status = "in_progress_low";
    statusLabel = "In Progress";
  }

  return {
    percentage,
    status,
    statusLabel,
    learnPct: Math.round(learnRatio * 100),
    speakPct: Math.round(speakRatio * 100),
    practicePct: Math.round(practiceRatio * 100),
    extraPct: Math.round(extraRatio * 100),
  };
}
