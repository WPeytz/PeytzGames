import type { PlayerAchievement } from '@/types/profile';

export const ACHIEVEMENT_DEFINITIONS: Omit<
  PlayerAchievement,
  'unlockedAt' | 'progress' | 'pinned'
>[] = [
  {
    id: 'first-steps',
    name: 'First Steps',
    description: 'Play your first PeytzGames game.',
    icon: 'spark',
  },
  {
    id: 'variety-player',
    name: 'Variety Player',
    description: 'Play five different games.',
    icon: 'grid',
  },
  {
    id: 'blocks-beginner',
    name: 'Blocks Beginner',
    description: 'Score 1,000 points in Blocks.',
    icon: 'grid',
  },
  {
    id: 'maze-runner',
    name: 'Maze Runner',
    description: 'Complete Labyrinth Escape.',
    icon: 'maze',
  },
  {
    id: 'world-devourer',
    name: 'World Devourer',
    description: 'Reach the World Core in World Eater.',
    icon: 'world',
  },
  {
    id: 'frequent-player',
    name: 'Frequent Player',
    description: 'Play on seven different days.',
    icon: 'calendar',
  },
];
