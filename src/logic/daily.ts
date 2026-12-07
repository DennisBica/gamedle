import { GameEntry, GameModeId } from '../types/game';

export const EPOCH_DATE = '2026-01-01';

export const MODE_MAX_GUESSES: Record<GameModeId, number> = {
  classic: 8,
  cover: 6,
  quote: 6,
  dossier: 5,
};

/**
 * Formats a Date into local YYYY-MM-DD so daily resets align with the player's local midnight.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function formatReadableDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getPuzzleNumber(dateKey: string): number {
  const epoch = parseDateKey(EPOCH_DATE).getTime();
  const target = parseDateKey(dateKey).getTime();
  const diffDays = Math.round((target - epoch) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays + 1);
}

export function getPastDateKeys(count: number, fromDate: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate() - i);
    keys.push(getLocalDateKey(d));
  }
  return keys;
}

/**
 * cyrb128 hash + mulberry32 PRNG for deterministic daily puzzle selection.
 */
function cyrb128(str: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface DailyTargetPools {
  all: GameEntry[];
  cover: GameEntry[];
  quote: GameEntry[];
  dossier: GameEntry[];
}

function pickFromPool(
  pool: GameEntry[],
  rand: () => number,
  excludedIds: Set<string>,
): GameEntry {
  const candidates = pool.filter((g) => !excludedIds.has(g.id));
  const source = candidates.length > 0 ? candidates : pool;
  if (source.length === 0) {
    throw new Error('Cannot pick daily target from an empty pool.');
  }
  const idx = Math.floor(rand() * source.length);
  return source[idx];
}

export function getDailyTargets(
  dateKey: string,
  gamesOrPools: GameEntry[] | DailyTargetPools,
): Record<GameModeId, GameEntry> {
  const pools: DailyTargetPools = Array.isArray(gamesOrPools)
    ? {
        all: gamesOrPools,
        cover: gamesOrPools,
        quote: gamesOrPools,
        dossier: gamesOrPools,
      }
    : gamesOrPools;

  if (pools.all.length < 4) {
    throw new Error('At least 4 games are required to pick distinct daily targets.');
  }

  const [seed] = cyrb128(`GAMEDLE-V2:${dateKey}`);
  const rand = mulberry32(seed);
  const used = new Set<string>();

  const quote = pickFromPool(pools.quote, rand, used);
  used.add(quote.id);

  const dossier = pickFromPool(pools.dossier, rand, used);
  used.add(dossier.id);

  const cover = pickFromPool(pools.cover, rand, used);
  used.add(cover.id);

  const classic = pickFromPool(pools.all, rand, used);

  return {
    classic,
    cover,
    quote,
    dossier,
  };
}

export function getRandomTarget(games: GameEntry[], excludeId?: string): GameEntry {
  const candidates = excludeId && games.length > 1
    ? games.filter((g) => g.id !== excludeId)
    : games;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}

export function getMsUntilLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  return Math.max(0, nextMidnight.getTime() - now.getTime());
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}
