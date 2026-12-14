// The single place to add games. Each entry shows up on the home page grid.
//
// - `embed: true`  → the game gets a /play/<slug> page that iframes `url`
//   (the game must allow being embedded, i.e. no X-Frame-Options/CSP block).
// - `embed: false` → the card links straight to `url`, which can be either a
//   first-party path or an external site.
// - `thumbnail` is optional: drop an image in /public/thumbs (e.g.
//   /public/thumbs/blocks.png) and set thumbnail: '/thumbs/blocks.png'.
//   Without one, a styled placeholder with the title is shown.

export type Game = {
  slug: string;
  title: string;
  tagline: string;
  url: string;
  embed: boolean;
  year: number;
  status: 'live' | 'beta' | 'coming soon';
  controls?: string;
  thumbnail?: string;
  /** Hide from the home grid and skip its /play page (config is kept). */
  hidden?: boolean;
  /** Show an online leaderboard on the play page (the game must report
   * scores to the host page via postMessage). */
  leaderboard?: boolean;
  /** Optional leaderboard heading shown below the game. */
  leaderboardTitle?: string;
  /** Whether each player's latest submitted value or personal best is ranked. */
  leaderboardMode?: 'best' | 'latest';
  /** How leaderboard scores are interpreted. 'points' (default): higher is
   * better, shown as a number. 'time': the score is milliseconds, lower is
   * better, shown as M:SS.mmm. */
  scoreKind?: 'points' | 'time';
  /** Single sign-on: the embedded game shares PeytzGames' Supabase project,
   * so the host page hands its session to the iframe via postMessage and the
   * game never shows its own login. Only enable for games on the SAME
   * Supabase project as PeytzGames. */
  sso?: boolean;
};

export const GAMES: Game[] = [
  {
    slug: 'blocks',
    title: 'Blocks',
    tagline: 'An original falling-block puzzle. How long can you survive?',
    url: 'https://peytzgames.com/games/blocks/',
    embed: true,
    year: 2026,
    status: 'live',
    controls: 'Click the board, then use the arrow keys.',
    leaderboard: true,
    thumbnail: '/thumbs/blocks.svg',
  },
  {
    slug: 'chess-lab',
    thumbnail: '/thumbs/chess-lab.webp',
    title: 'Chess Lab',
    tagline: 'Play a bot at three difficulty levels or practice 83 checkmate puzzles.',
    url: 'https://peytzgames.com/games/chess-lab/',
    embed: true,
    year: 2026,
    status: 'beta',
    controls: 'Drag a piece or select it and its destination. Use Hint for a clue or review missed puzzles.',
  },
  {
    slug: 'blackjack',
    title: 'Blackjack',
    tagline: 'Beat the dealer with virtual chips. Blackjack pays 3:2.',
    url: 'https://peytzgames.com/games/blackjack/',
    embed: true,
    year: 2026,
    status: 'live',
    thumbnail: '/thumbs/blackjack.svg',
  },
  {
    slug: 'hearts',
    title: 'Hearts',
    tagline: 'Dodge the queen of spades or shoot the moon against three computer opponents.',
    url: 'https://peytzgames.com/games/hearts/',
    embed: true,
    year: 2026,
    status: 'live',
    controls: 'Select three cards to pass, then click or tap a highlighted card to play. Lowest score wins.',
    thumbnail: '/thumbs/hearts.svg',
  },
  {
    slug: 'worldforge',
    title: 'Worldforge',
    tagline:
      'Play eight mysterious cards into a tiny world. Every choice evolves what came before—and the order decides what survives.',
    url: 'https://peytzgames.com/games/worldforge/',
    embed: true,
    year: 2026,
    status: 'beta',
    controls: 'Choose each card once. Replay in a different order to discover new reactions and endings.',
    thumbnail: '/thumbs/worldforge.png',
  },
  {
    slug: 'poker',
    title: 'Poker Home Games',
    tagline:
      'Create a private Texas Hold’em table, send one link, and play with friends in real time.',
    url: '/poker/',
    embed: false,
    year: 2026,
    status: 'live',
    controls: 'Create or join a private table. No account or download required.',
    thumbnail: '/thumbs/poker.webp',
  },
  {
    slug: 'quickmind',
    title: 'QuickMind',
    tagline:
      'Fast, adaptive training across arithmetic, algebra, calculus, statistics, probability, logic, patterns, and more.',
    url: 'https://peytzgames.com/games/quickmind/',
    embed: true,
    year: 2026,
    status: 'live',
    controls: 'Type your answer and press Enter. Keyboard-first, touch-ready.',
    thumbnail: '/thumbs/quickmind.png',
    leaderboard: true,
    leaderboardTitle: 'Rating leaderboard',
    leaderboardMode: 'latest',
  },
  {
    slug: 'arena-of-ash',
    title: 'Arena of Ash',
    tagline:
      'Rise from fresh blood to arena champion in a turn-based gladiator RPG. Train, trade, and fight your way through the Seven Arenas.',
    url: 'https://peytzgames.com/games/arena-of-ash/',
    embed: true,
    year: 2026,
    status: 'beta',
    controls: 'Choose actions with mouse or touch. Manage stamina, distance, equipment, and training between fights.',
    thumbnail: '/thumbs/arena-of-ash.svg',
    hidden: true,
  },
  {
    slug: 'labyrinth-escape',
    title: 'Labyrinth Escape',
    tagline:
      'Race through eight ever-changing mazes, each with a world of its own. Find the light and escape as fast as you can.',
    url: 'https://peytzgames.com/games/labyrinth-escape/',
    embed: true,
    year: 2026,
    status: 'live',
    controls: 'WASD or arrows to move · swipe or use the on-screen controls on mobile.',
    thumbnail: '/thumbs/labyrinth-escape.svg',
    leaderboard: true,
    scoreKind: 'time',
  },
  {
    slug: 'worldeater',
    title: 'World Eater',
    tagline:
      'An eat-and-grow speedrun. Devour a tiny world region by region — backyard to city to mountaintop — then swallow the World Core. Race the clock, dodge cats, cars and tanks.',
    url: 'https://peytzgames.com/games/worldeater/',
    embed: true,
    year: 2026,
    status: 'live',
    controls: 'WASD or arrows to move · eat things smaller than you · R to restart · M to mute.',
    thumbnail: '/thumbs/worldeater.svg',
    leaderboard: true,
    scoreKind: 'time',
  },
  {
    slug: 'gravityflipper',
    title: 'GravityFlipper',
    tagline:
      "A precision puzzle-platformer where you can't jump — you flip gravity. Reach the portal across 10 single-screen levels.",
    url: 'https://peytzgames.com/games/gravityflipper/',
    embed: true,
    year: 2026,
    status: 'live',
    controls: 'A/D or ←/→ to move · Space to flip gravity · R to restart.',
    thumbnail: '/thumbs/gravityflipper.svg',
    leaderboard: true,
    scoreKind: 'time',
  },
  {
    slug: 'liferunner',
    title: 'LifeRunner',
    tagline:
      'A life simulation where time, energy, and money are limited — feel the tradeoffs.',
    url: '/games/liferunner/',
    embed: false,
    year: 2026,
    status: 'live',
    thumbnail: '/thumbs/liferunner.svg',
  },
  {
    slug: 'lastnamelegacy',
    title: 'LastNameLegacy',
    tagline:
      'I show you a famous surname, you guess the first name. Scored by AI.',
    url: 'https://lastnamelegacy.com/play?mode=historical',
    embed: true,
    year: 2026,
    status: 'live',
    controls: 'Type everything you know about the person, then submit for an AI score.',
    sso: true,
    thumbnail: '/thumbs/lastnamelegacy.svg',
  },
  {
    slug: 'eloquiz',
    title: 'EloQuiz',
    tagline:
      'Adaptive math practice with an Elo-rating system — always playing at the edge of your ability.',
    url: 'https://eloquiz.dk',
    embed: true,
    year: 2025,
    status: 'live',
    hidden: true,
  },
  {
    slug: 'buildthefuture',
    title: 'BuildTheFuture',
    tagline:
      'A trivia journey through the ages — answer your way from Ancient Egypt to the AI era.',
    url: 'https://peytzgames.com/games/buildthefuture/',
    embed: true,
    year: 2024,
    status: 'live',
    controls: 'Type your answer, then press Check Answer.',
    thumbnail: '/thumbs/buildthefuture.svg',
    hidden: true,
  },
  {
    slug: 'liftoffjump',
    title: 'LiftoffJump',
    tagline:
      'A Doodle Jump-style climb — auto-bounce an astronaut from city rooftops all the way to the Moon.',
    url: 'https://peytzgames.com/games/liftoffjump/',
    embed: true,
    year: 2026,
    status: 'live',
    controls: 'A/D or ←/→ to move · Space/Enter to start or restart.',
    thumbnail: '/thumbs/liftoffjump.svg',
    leaderboard: true,
  },
  {
    slug: 'peytzpvp',
    title: 'PeytzPvP',
    tagline:
      'Hardcore Games-style PvP for Minecraft Paper servers. Arenas, kits, one winner.',
    url: 'https://www.peytzpvp.com',
    embed: true,
    year: 2026,
    status: 'live',
    thumbnail: '/thumbs/peytzpvp.svg',
    hidden: true,
  },
];
