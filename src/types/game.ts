export type GameModeId = 'classic' | 'cover' | 'quote' | 'dossier';

export type Perspective =
  | 'First-Person'
  | 'Third-Person'
  | 'Top-Down'
  | 'Side-Scroller'
  | 'Isometric'
  | 'Fixed / Mixed';

export type PlayMode = 'Single-Player' | 'Multiplayer' | 'Both';

export type TileStatus = 'correct' | 'partial' | 'wrong';

export type Direction = 'up' | 'down' | 'none';

export type GameRoundStatus = 'playing' | 'won' | 'lost';

export interface GameEntry {
  id: string;
  title: string;
  aliases?: string[];
  year: number;
  developer: string;
  publisher: string;
  genres: string[];
  platforms: string[];
  metacritic: number;
  perspective: Perspective;
  mode: PlayMode;
  franchise: string;
  setting: string;
  quote?: string;
  quoteSpeaker?: string;
  clues?: [string, string, string, string, string];
  accentColor: string;
  coverUrl?: string;
  screenshotUrl?: string;
  igdbId?: number;
  source?: 'curated' | 'igdb';
}

export interface GuessComparison {
  guess: GameEntry;
  isExactWin: boolean;
  year: {
    status: TileStatus;
    direction: Direction;
  };
  developer: {
    status: TileStatus;
    samePublisher: boolean;
  };
  genres: {
    status: TileStatus;
    matched: string[];
  };
  platforms: {
    status: TileStatus;
    matched: string[];
  };
  metacritic: {
    status: TileStatus;
    direction: Direction;
  };
  perspective: {
    status: TileStatus;
  };
  mode: {
    status: TileStatus;
  };
}

export interface DeductionSummary {
  yearMin: number | null;
  yearMax: number | null;
  exactYear: number | null;
  scoreMin: number | null;
  scoreMax: number | null;
  exactScore: number | null;
  confirmedDeveloper: string | null;
  confirmedPublisher: string | null;
  confirmedPerspective: Perspective | null;
  confirmedMode: PlayMode | null;
  confirmedGenres: string[];
  confirmedPlatforms: string[];
}

export interface ModeRoundState {
  guesses: string[];
  status: GameRoundStatus;
}

export interface DailyProgress {
  dateKey: string;
  modes: Record<GameModeId, ModeRoundState>;
}

export interface ModeStats {
  played: number;
  won: number;
  currentStreak: number;
  maxStreak: number;
  lastWinDate: string | null;
  guessDistribution: Record<number, number>;
}

export type AllStats = Record<GameModeId, ModeStats>;

export interface UnlimitedStats {
  streak: number;
  bestStreak: number;
  played: number;
  won: number;
}
