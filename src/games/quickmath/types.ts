export type Category =
  | 'addition'
  | 'subtraction'
  | 'multiplication'
  | 'division'
  | 'mixed';

export type GameMode = 'sprint' | 'accuracy' | 'endless' | 'daily';

export type DomainId =
  | 'arithmetic'
  | 'algebra'
  | 'calculus'
  | 'statistics'
  | 'probability'
  | 'linear-algebra'
  | 'logic'
  | 'patterns'
  | 'estimation';

export type Question = {
  id: string;
  prompt: string;
  answer: string | number;
  aliases?: string[];
  tolerance?: number;
  choices?: string[];
  domain: DomainId;
  category: string;
  rating: number;
  label: string;
  context?: string;
};

export type AnswerRecord = {
  question: Question;
  correct: boolean;
  responseMs: number;
  submitted: string;
  ratingDelta: number;
};

export type PlayerStats = {
  rating: number;
  peakRating: number;
  currentDailyStreak: number;
  bestDailyStreak: number;
  gamesPlayed: number;
  correctAnswers: number;
  totalAnswers: number;
  totalResponseMs: number;
  fastestSolveMs: number | null;
  bestRoundStreak: number;
  highestScore: number;
  lastPlayedDate: string | null;
  recentRatings: number[];
};

export type GameResult = {
  mode: GameMode;
  score: number;
  accuracy: number;
  averageMs: number;
  bestStreak: number;
  ratingDelta: number;
  oldRating: number;
  newRating: number;
  weakness: string;
  strength: string;
  isPersonalBest: boolean;
};

export type SeededRandom = () => number;
