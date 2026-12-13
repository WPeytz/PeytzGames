import type { AnswerRecord, GameResult, PlayerStats } from './types';

const STORAGE_KEY = 'peytzgames:quickmath:v1';

export const defaultStats: PlayerStats = {
  rating: 1000,
  peakRating: 1000,
  currentDailyStreak: 0,
  bestDailyStreak: 0,
  gamesPlayed: 0,
  correctAnswers: 0,
  totalAnswers: 0,
  totalResponseMs: 0,
  fastestSolveMs: null,
  bestRoundStreak: 0,
  highestScore: 0,
  lastPlayedDate: null,
  recentRatings: [1000],
};

export function loadStats(): PlayerStats {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? { ...defaultStats, ...JSON.parse(stored) } : { ...defaultStats };
  } catch {
    return { ...defaultStats };
  }
}

function localDate(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toLocaleDateString('en-CA');
}

export function saveRound(
  current: PlayerStats,
  answers: AnswerRecord[],
  result: GameResult,
): PlayerStats {
  const today = localDate();
  const yesterday = localDate(-1);
  let currentDailyStreak = current.currentDailyStreak;
  if (current.lastPlayedDate !== today) {
    currentDailyStreak =
      current.lastPlayedDate === yesterday ? current.currentDailyStreak + 1 : 1;
  }

  const correct = answers.filter((answer) => answer.correct);
  const next: PlayerStats = {
    ...current,
    rating: result.newRating,
    peakRating: Math.max(current.peakRating, result.newRating),
    currentDailyStreak,
    bestDailyStreak: Math.max(current.bestDailyStreak, currentDailyStreak),
    gamesPlayed: current.gamesPlayed + 1,
    correctAnswers: current.correctAnswers + correct.length,
    totalAnswers: current.totalAnswers + answers.length,
    totalResponseMs:
      current.totalResponseMs + answers.reduce((sum, answer) => sum + answer.responseMs, 0),
    fastestSolveMs:
      correct.length === 0
        ? current.fastestSolveMs
        : Math.min(
            current.fastestSolveMs ?? Number.POSITIVE_INFINITY,
            ...correct.map((answer) => answer.responseMs),
          ),
    bestRoundStreak: Math.max(current.bestRoundStreak, result.bestStreak),
    highestScore: Math.max(current.highestScore, result.score),
    lastPlayedDate: today,
    recentRatings: [...current.recentRatings, result.newRating].slice(-16),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}
