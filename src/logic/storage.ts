import {
  AllStats,
  DailyProgress,
  GameModeId,
  ModeRoundState,
  ModeStats,
  UnlimitedStats,
} from '../types/game';
import { getLocalDateKey, parseDateKey } from './daily';

const DAILY_STORAGE_KEY = 'gamedle_v1_daily';
const STATS_STORAGE_KEY = 'gamedle_v1_stats';
const UNLIMITED_STORAGE_KEY = 'gamedle_v1_unlimited';

function createEmptyRound(): ModeRoundState {
  return { guesses: [], status: 'playing' };
}

export function createEmptyDailyProgress(dateKey: string): DailyProgress {
  return {
    dateKey,
    modes: {
      classic: createEmptyRound(),
      cover: createEmptyRound(),
      quote: createEmptyRound(),
      dossier: createEmptyRound(),
    },
  };
}

function createEmptyModeStats(): ModeStats {
  return {
    played: 0,
    won: 0,
    currentStreak: 0,
    maxStreak: 0,
    lastWinDate: null,
    guessDistribution: {},
  };
}

export function createEmptyAllStats(): AllStats {
  return {
    classic: createEmptyModeStats(),
    cover: createEmptyModeStats(),
    quote: createEmptyModeStats(),
    dossier: createEmptyModeStats(),
  };
}

type DailyMap = Record<string, DailyProgress>;

function readDailyMap(): DailyMap {
  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as DailyMap;
  } catch {
    return {};
  }
}

function writeDailyMap(map: DailyMap): void {
  try {
    localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadDailyProgress(dateKey: string): DailyProgress {
  const map = readDailyMap();
  const found = map[dateKey];
  if (!found) return createEmptyDailyProgress(dateKey);
  return {
    dateKey,
    modes: {
      classic: found.modes?.classic ?? createEmptyRound(),
      cover: found.modes?.cover ?? createEmptyRound(),
      quote: found.modes?.quote ?? createEmptyRound(),
      dossier: found.modes?.dossier ?? createEmptyRound(),
    },
  };
}

export function loadAllDailyMap(): DailyMap {
  return readDailyMap();
}

export function saveDailyProgress(progress: DailyProgress): void {
  const map = readDailyMap();
  map[progress.dateKey] = progress;
  writeDailyMap(map);
}

export function loadStats(): AllStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return createEmptyAllStats();
    const parsed = JSON.parse(raw) as Partial<AllStats>;
    return {
      classic: { ...createEmptyModeStats(), ...parsed.classic },
      cover: { ...createEmptyModeStats(), ...parsed.cover },
      quote: { ...createEmptyModeStats(), ...parsed.quote },
      dossier: { ...createEmptyModeStats(), ...parsed.dossier },
    };
  } catch {
    return createEmptyAllStats();
  }
}

export function saveStats(stats: AllStats): void {
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

function isConsecutiveDay(previousDateKey: string | null, currentDateKey: string): boolean {
  if (!previousDateKey) return false;
  const prev = parseDateKey(previousDateKey).getTime();
  const curr = parseDateKey(currentDateKey).getTime();
  const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
  return diffDays === 1;
}

export function recordDailyOutcome(
  stats: AllStats,
  mode: GameModeId,
  won: boolean,
  guessCount: number,
  dateKey: string,
): AllStats {
  const todayKey = getLocalDateKey();
  const current = stats[mode];
  const nextDist = { ...current.guessDistribution };
  if (won) {
    nextDist[guessCount] = (nextDist[guessCount] ?? 0) + 1;
  }

  let nextStreak = current.currentStreak;
  let nextLastWin = current.lastWinDate;

  // Only advance daily streak when playing today's live puzzle
  if (dateKey === todayKey) {
    if (won) {
      if (current.lastWinDate === dateKey) {
        nextStreak = current.currentStreak;
      } else if (isConsecutiveDay(current.lastWinDate, dateKey)) {
        nextStreak = current.currentStreak + 1;
      } else {
        nextStreak = 1;
      }
      nextLastWin = dateKey;
    } else {
      nextStreak = 0;
    }
  }

  const updated: AllStats = {
    ...stats,
    [mode]: {
      played: current.played + 1,
      won: current.won + (won ? 1 : 0),
      currentStreak: nextStreak,
      maxStreak: Math.max(current.maxStreak, nextStreak),
      lastWinDate: nextLastWin,
      guessDistribution: nextDist,
    },
  };

  saveStats(updated);
  return updated;
}

export function loadUnlimitedStats(): UnlimitedStats {
  try {
    const raw = localStorage.getItem(UNLIMITED_STORAGE_KEY);
    if (!raw) return { streak: 0, bestStreak: 0, played: 0, won: 0 };
    return JSON.parse(raw) as UnlimitedStats;
  } catch {
    return { streak: 0, bestStreak: 0, played: 0, won: 0 };
  }
}

export function saveUnlimitedStats(stats: UnlimitedStats): void {
  try {
    localStorage.setItem(UNLIMITED_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}
