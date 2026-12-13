import { ACHIEVEMENT_DEFINITIONS } from '@/data/achievements';
import { GAMES } from '@/data/games';
import type { PlayerProfile } from '@/types/profile';

const featuredSlugs = [
  'quickmind',
  'labyrinth-escape',
  'worldeater',
  'gravityflipper',
  'blocks',
  'liferunner',
  'lastnamelegacy',
  'liftoffjump',
] as const;

const metricLabels: Record<(typeof featuredSlugs)[number], string> = {
  quickmind: 'Rating',
  'labyrinth-escape': 'Fastest escape',
  worldeater: 'Best time',
  gravityflipper: 'Fastest run',
  blocks: 'High score',
  liferunner: 'Best score',
  lastnamelegacy: 'Legacy score',
  liftoffjump: 'Highest score',
};

/**
 * Zero-value render model. It contains no sample player claims: authenticated
 * identity and score-backed values are applied from Supabase before the page
 * is revealed.
 */
export const EMPTY_PROFILE: PlayerProfile = {
  user: {
    id: '',
    username: 'Player',
    bio: '',
    joinedAt: new Date(0).toISOString(),
  },
  level: 1,
  xp: 0,
  xpForNextLevel: 120,
  stats: {
    gamesPlayed: 0,
    totalSessions: 0,
    achievementsUnlocked: 0,
    currentStreak: 0,
    personalBests: 0,
    mostPlayedGame: '—',
  },
  games: featuredSlugs.map((slug) => {
    const game = GAMES.find((candidate) => candidate.slug === slug)!;
    return {
      slug,
      title: game.title,
      thumbnail: game.thumbnail,
      lastPlayedAt: null,
      sessions: 0,
      metricLabel: metricLabels[slug],
      metricValue: '—',
    };
  }),
  achievements: ACHIEVEMENT_DEFINITIONS.map((achievement) => ({
    ...achievement,
    unlockedAt: null,
  })),
  activity: [],
};
