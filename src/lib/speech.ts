/**
 * Client-side Web Speech API helpers for Text-to-Speech (TTS)
 * and Pronunciation Scoring (1–5 stars + 0–100 score).
 */

export function speakWord(word: string, rate = 0.85): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "en-US";
    utterance.rate = rate;
    utterance.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find(
        (v) =>
          v.lang.startsWith("en-US") &&
          (v.name.includes("Google") ||
            v.name.includes("Samantha") ||
            v.name.includes("Zira") ||
            v.name.includes("Aria"))
      ) || voices.find((v) => v.lang.startsWith("en"));

    if (preferred) utterance.voice = preferred;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore browser speech synthesis errors
  }
}

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export interface PronunciationResult {
  transcript: string;
  score: number; // 0..100
  stars: number; // 1..5
  feedback: string;
}

export function evaluatePronunciation(
  targetWord: string,
  spokenTranscript: string,
  confidence = 0.85
): PronunciationResult {
  const target = normalizeText(targetWord);
  const spoken = normalizeText(spokenTranscript);

  if (!spoken) {
    return {
      transcript: "",
      score: 20,
      stars: 1,
      feedback: "Let's try speaking a little louder!",
    };
  }

  // Exact match or contained word match (preschoolers often say "a bird" or "it's a cat")
  const tokens = spoken.split(/\s+/);
  let bestSimilarity = 0;

  if (spoken === target || tokens.includes(target)) {
    bestSimilarity = 1;
  } else {
    // Check full phrase and individual tokens
    const candidates = [spoken, ...tokens];
    for (const cand of candidates) {
      const dist = levenshtein(target, cand);
      const maxLen = Math.max(target.length, cand.length, 1);
      const sim = Math.max(0, 1 - dist / maxLen);
      if (sim > bestSimilarity) bestSimilarity = sim;
    }
  }

  // Blend text similarity (82%) + ASR confidence (18%)
  const confFactor = Math.min(Math.max(confidence || 0.8, 0.5), 1);
  const rawScore = Math.round((bestSimilarity * 0.82 + confFactor * 0.18) * 100);
  const score = Math.min(100, Math.max(20, rawScore));

  let stars = 1;
  let feedback = "Good try! Listen again and repeat.";

  if (score >= 90) {
    stars = 5;
    feedback = "Amazing! Perfect pronunciation!";
  } else if (score >= 76) {
    stars = 4;
    feedback = "Great job! Almost perfect!";
  } else if (score >= 60) {
    stars = 3;
    feedback = "Nice effort! Try saying it clearly.";
  } else if (score >= 42) {
    stars = 2;
    feedback = "Keep going! Listen to the word and try again.";
  }

  return {
    transcript: spokenTranscript,
    score,
    stars,
    feedback,
  };
}
