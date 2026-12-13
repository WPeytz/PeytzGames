import type { Category, Question, SeededRandom } from './types';

const labels = {
  addition: 'Addition',
  subtraction: 'Subtraction',
  multiplication: 'Multiplication',
  division: 'Division',
} as const;

export function mulberry32(seed: number): SeededRandom {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const integer = (random: SeededRandom, min: number, max: number) =>
  Math.floor(random() * (max - min + 1)) + min;

function pickCategory(
  category: Category,
  random: SeededRandom,
): Exclude<Category, 'mixed'> {
  if (category !== 'mixed') return category;
  const choices = ['addition', 'subtraction', 'multiplication', 'division'] as const;
  return choices[integer(random, 0, choices.length - 1)];
}

export function generateQuestion(
  playerRating: number,
  category: Category,
  random: SeededRandom = Math.random,
  recentPrompts: string[] = [],
): Question {
  const level = Math.max(0, Math.min(8, Math.floor((playerRating - 700) / 175)));
  const operation = pickCategory(category, random);
  let a = 0;
  let b = 0;
  let answer = 0;
  let prompt = '';

  for (let attempt = 0; attempt < 10; attempt += 1) {
    if (operation === 'addition') {
      const ceiling = [20, 50, 100, 250, 500, 999, 2500, 5000, 9999][level];
      a = integer(random, Math.max(2, Math.floor(ceiling * 0.12)), ceiling);
      b = integer(random, Math.max(2, Math.floor(ceiling * 0.12)), ceiling);
      answer = a + b;
      prompt = `${a} + ${b}`;
    } else if (operation === 'subtraction') {
      const ceiling = [20, 50, 100, 250, 500, 999, 2500, 5000, 9999][level];
      a = integer(random, Math.max(5, Math.floor(ceiling * 0.25)), ceiling);
      b = integer(random, 2, a - 1);
      answer = a - b;
      prompt = `${a} − ${b}`;
    } else if (operation === 'multiplication') {
      const factors = [5, 7, 9, 12, 16, 24, 35, 49, 75][level];
      a = integer(random, 2, factors);
      b = integer(random, 2, level >= 5 ? factors : Math.min(12, factors + 2));
      answer = a * b;
      prompt = `${a} × ${b}`;
    } else {
      const divisorMax = [5, 7, 9, 12, 16, 24, 35, 49, 75][level];
      b = integer(random, 2, divisorMax);
      answer = integer(random, 2, level >= 5 ? divisorMax : Math.min(12, divisorMax + 2));
      a = b * answer;
      prompt = `${a} ÷ ${b}`;
    }
    if (!recentPrompts.includes(prompt)) break;
  }

  const operationWeight =
    operation === 'multiplication' || operation === 'division' ? 55 : 0;
  const questionRating = 720 + level * 175 + operationWeight + integer(random, -35, 35);

  return {
    id: `${Date.now()}-${Math.floor(random() * 1_000_000)}`,
    prompt,
    answer,
    domain: 'arithmetic',
    category: operation,
    rating: questionRating,
    label:
      operation === 'multiplication' && Math.max(a, b) > 20
        ? 'Multiplication over 20'
        : `${labels[operation]} under pressure`,
  };
}
