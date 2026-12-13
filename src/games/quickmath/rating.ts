import type { AnswerRecord, Question } from './types';

export function calculateQuestionRatingDelta(
  playerRating: number,
  question: Question,
  correct: boolean,
  responseMs: number,
): number {
  const expected = 1 / (1 + 10 ** ((question.rating - playerRating) / 400));
  const targetMs = Math.max(1600, 5200 - (question.rating - 700) * 1.6);
  const speedFactor = correct
    ? Math.max(0.72, Math.min(1.18, targetMs / Math.max(responseMs, 500)))
    : 0;
  const raw = 18 * (speedFactor - expected);
  return Math.round(Math.max(-15, Math.min(15, raw)));
}

export function performanceInsight(
  answers: AnswerRecord[],
  kind: 'strength' | 'weakness',
): string {
  if (!answers.length) return kind === 'strength' ? 'Ready to build momentum' : 'No pattern yet';

  const grouped = new Map<string, { correct: number; total: number; time: number }>();
  for (const record of answers) {
    const current = grouped.get(record.question.label) ?? {
      correct: 0,
      total: 0,
      time: 0,
    };
    current.total += 1;
    current.correct += Number(record.correct);
    current.time += record.responseMs;
    grouped.set(record.question.label, current);
  }

  const ranked = [...grouped.entries()].map(([label, data]) => ({
    label,
    score: data.correct / data.total - data.time / data.total / 20000,
  }));
  ranked.sort((a, b) => b.score - a.score);
  return kind === 'strength'
    ? ranked[0]?.label ?? 'Consistent pace'
    : ranked[ranked.length - 1]?.label ?? 'No clear weakness';
}
