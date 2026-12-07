import { GAMES } from './games';
import rawIgdbGames from './igdb-games.json';
import { GameEntry } from '../types/game';
import { mergeCatalogs } from '../logic/igdbMapper';

const igdbGames = (rawIgdbGames as unknown as GameEntry[]) ?? [];

export const ALL_GAMES: GameEntry[] = mergeCatalogs(GAMES, igdbGames);

export const QUOTE_GAMES: GameEntry[] = ALL_GAMES.filter(
  (g) => Boolean(g.quote && g.quoteSpeaker),
);

export const DOSSIER_GAMES: GameEntry[] = ALL_GAMES.filter(
  (g) => Array.isArray(g.clues) && g.clues.length === 5,
);

const gamesWithOfficialCover = ALL_GAMES.filter((g) => Boolean(g.coverUrl));

export const COVER_GAMES: GameEntry[] =
  gamesWithOfficialCover.length >= 10 ? gamesWithOfficialCover : ALL_GAMES;

export const GAMES_BY_ID = new Map<string, GameEntry>(
  ALL_GAMES.map((g) => [g.id, g]),
);

export const CATALOG_META = {
  totalCount: ALL_GAMES.length,
  curatedCount: GAMES.length,
  igdbSyncedCount: igdbGames.length,
  coverArtCount: gamesWithOfficialCover.length,
};
