export type GameProgress = {
  slug: string;
  title: string;
  thumbnail?: string;
  lastPlayedAt: string | null;
  sessions: number;
  metricLabel: string;
  metricValue: string;
};

export type PlayerAchievement = {
  id: string;
  name: string;
  description: string;
  icon: 'spark' | 'grid' | 'maze' | 'world' | 'calendar';
  unlockedAt: string | null;
  progress?: number;
  target?: number;
  pinned?: boolean;
};

export type ActivityItem = {
  id: string;
  type: 'score' | 'completion' | 'played' | 'achievement' | 'rating';
  text: string;
  timestamp: string;
  gameSlug?: string;
  thumbnail?: string;
};

export type PlayerProfile = {
  user: {
    id: string;
    username: string;
    displayName?: string;
    bio: string;
    joinedAt: string;
    avatarUrl?: string;
  };
  level: number;
  xp: number;
  xpForNextLevel: number;
  stats: {
    gamesPlayed: number;
    totalSessions: number;
    achievementsUnlocked: number;
    currentStreak: number;
    personalBests: number;
    mostPlayedGame: string;
  };
  games: GameProgress[];
  achievements: PlayerAchievement[];
  activity: ActivityItem[];
};
