import { supabase } from '@/lib/supabase';

export type PokerSettings = {
  maxPlayers: number;
  startingChips: number;
  smallBlind: number;
  bigBlind: number;
  turnTimer: number;
  blindIncreaseMinutes: number | null;
  spectatorsAllowed: boolean;
};

export type PokerPlayer = {
  id: string;
  nickname: string;
  seat: number | null;
  chips: number;
  ready: boolean;
  isHost: boolean;
  isSpectator: boolean;
  connected: boolean;
  eliminated: boolean;
  currentBet: number;
  folded: boolean;
  allIn: boolean;
  holeCards?: number[];
};

export type PokerSnapshot = {
  lobby: {
    id: string;
    code: string;
    name: string;
    status: 'lobby' | 'playing' | 'finished';
    settings: PokerSettings;
    gameNumber: number;
  };
  me: PokerPlayer;
  players: PokerPlayer[];
  spectators: PokerPlayer[];
  messages: Array<{
    id: number;
    kind: 'chat' | 'activity';
    nickname: string | null;
    body: string;
    createdAt: string;
  }>;
  game: null | {
    smallBlind?: number;
    bigBlind?: number;
    handNumber: number;
    street: 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';
    board: number[];
    pot: number;
    dealerSeat: number;
    actorSeat: number | null;
    currentBet: number;
    minRaise: number;
    deadline: string | null;
    lastResult: string | null;
    legalActions: Record<string, number | boolean>;
  };
};

const GUEST_ID_KEY = 'peytzgames:poker:guest-id';

export function getGuestId() {
  let id = localStorage.getItem(GUEST_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(GUEST_ID_KEY, id);
  }
  return id;
}

export function tokenKey(code: string) {
  return `peytzgames:poker:${code.toUpperCase()}:token`;
}

export function getPlayerToken(code: string) {
  return localStorage.getItem(tokenKey(code));
}

export function savePlayerToken(code: string, token: string) {
  localStorage.setItem(tokenKey(code), token);
}

export async function getPeytzName() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return '';
  const { data } = await supabase
    .from('profiles')
    .select('display_name, username')
    .eq('id', user.id)
    .maybeSingle();
  return data?.display_name || data?.username || user.user_metadata?.username || '';
}

export async function pokerRpc<T>(name: string, args: Record<string, unknown>) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message.replace(/^P0001:\s*/i, ''));
  return data as T;
}

export function formatChips(value: number) {
  return new Intl.NumberFormat('en-US').format(value);
}

const SUITS = ['♣', '♦', '♥', '♠'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export function cardInfo(card: number) {
  const suit = SUITS[Math.floor(card / 13)] ?? '?';
  const rank = RANKS[card % 13] ?? '?';
  return { rank, suit, red: suit === '♦' || suit === '♥' };
}

export function cleanLobbyCode(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function pokerError(error: unknown) {
  const raw = error instanceof Error ? error.message : 'Something went wrong.';
  const messages: Record<string, string> = {
    INVALID_NICKNAME: 'Choose a nickname between 2 and 20 characters.',
    BIG_BLIND_TOO_SMALL: 'The big blind must be larger than the small blind.',
    SPECTATORS_DISABLED: 'Spectators are not enabled for this game.',
    TOO_MANY_PLAYERS: 'The player limit cannot be lower than the number already seated.',
    LOBBY_NOT_FOUND: 'That home game is unavailable. Check the code and try again.',
    LOBBY_FULL: 'This home game is full.',
    GAME_IN_PROGRESS: 'This hand is already in progress.',
    NICKNAME_TAKEN: 'That nickname is already being used in this lobby.',
    INVALID_TOKEN: 'Your seat could not be restored. Join the lobby again.',
    NOT_HOST: 'Only the host can do that.',
    NOT_READY: 'Everyone needs to be ready before the game starts.',
    NOT_YOUR_TURN: 'It is not your turn.',
    ILLEGAL_ACTION: 'That action is not available right now.',
  };
  return messages[raw] ?? raw;
}
