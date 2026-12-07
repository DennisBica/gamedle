import { GameEntry, Perspective, PlayMode } from '../types/game';

export interface RawIgdbGame {
  id: number;
  name: string;
  first_release_date?: number;
  total_rating?: number;
  aggregated_rating?: number;
  cover?: { image_id?: string };
  screenshots?: Array<{ image_id?: string }>;
  genres?: Array<{ name?: string }>;
  platforms?: Array<{ name?: string }>;
  player_perspectives?: Array<{ name?: string }>;
  game_modes?: Array<{ name?: string }>;
  franchises?: Array<{ name?: string }>;
  themes?: Array<{ name?: string }>;
  involved_companies?: Array<{
    developer?: boolean;
    publisher?: boolean;
    company?: { name?: string };
  }>;
}

const ACCENT_PALETTE = [
  '#10b981',
  '#38bdf8',
  '#f59e0b',
  '#a855f7',
  '#ef4444',
  '#ec4899',
  '#06b6d4',
  '#84cc16',
];

export function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/\s*\(\d{4}\)$/, '')
    .replace(/[^a-z0-9]/g, '');
}

export function mapIgdbGenre(name: string): string | null {
  const n = name.toLowerCase();
  if (n.includes('role-playing') || n === 'rpg') return 'RPG';
  if (n.includes('shooter')) return 'Shooter';
  if (n.includes('platform')) return 'Platformer';
  if (n.includes('adventure')) return 'Adventure';
  if (n.includes('strategy') || n.includes('tactical') || n.includes('turn-based') || n.includes('real time strategy')) {
    return 'Strategy';
  }
  if (n.includes('simulator') || n.includes('simulation')) return 'Simulation';
  if (n.includes('puzzle') || n.includes('point-and-click')) return 'Puzzle';
  if (n.includes('fighting')) return 'Fighting';
  if (n.includes('racing')) return 'Racing';
  if (n.includes('hack and slash') || n.includes('beat') || n.includes('arcade')) return 'Action';
  if (n.includes('moba')) return 'MOBA';
  if (n.includes('card')) return 'Card / Deckbuilder';
  if (n.includes('sport')) return 'Party';
  return null;
}

export function mapIgdbPlatform(name: string): string | null {
  const n = name.toLowerCase();
  if (n.includes('pc') || n.includes('windows') || n.includes('linux') || n.includes('mac') || n.includes('dos')) {
    return 'PC';
  }
  if (n.includes('playstation') || n.includes('ps') || n.includes('psp') || n.includes('vita')) {
    return 'PlayStation';
  }
  if (n.includes('xbox')) return 'Xbox';
  if (
    n.includes('nintendo') ||
    n.includes('switch') ||
    n.includes('wii') ||
    n.includes('gamecube') ||
    n.includes('game boy') ||
    n.includes('snes') ||
    n.includes('nes') ||
    n.includes('3ds') ||
    n.includes('ds')
  ) {
    return 'Nintendo';
  }
  if (n.includes('ios') || n.includes('android') || n.includes('mobile')) return 'Mobile';
  if (n.includes('arcade')) return 'Arcade';
  return null;
}

export function mapIgdbPerspective(names: string[]): Perspective {
  const joined = names.map((s) => s.toLowerCase());
  if (joined.some((s) => s.includes('first person'))) return 'First-Person';
  if (joined.some((s) => s.includes('third person'))) return 'Third-Person';
  if (joined.some((s) => s.includes('isometric'))) return 'Isometric';
  if (joined.some((s) => s.includes('side view'))) return 'Side-Scroller';
  if (joined.some((s) => s.includes('bird view') || s.includes('top-down'))) return 'Top-Down';
  return 'Fixed / Mixed';
}

export function mapIgdbPlayMode(names: string[]): PlayMode {
  const lower = names.map((s) => s.toLowerCase());
  const hasSingle = lower.some((s) => s.includes('single'));
  const hasMulti = lower.some(
    (s) =>
      s.includes('multiplayer') ||
      s.includes('co-operative') ||
      s.includes('mmo') ||
      s.includes('battle royale') ||
      s.includes('split screen'),
  );
  if (hasSingle && hasMulti) return 'Both';
  if (hasMulti) return 'Multiplayer';
  return 'Single-Player';
}

export function buildIgdbCoverUrl(imageId?: string): string | undefined {
  if (!imageId) return undefined;
  return `https://images.igdb.com/igdb/image/upload/t_cover_big/${imageId}.jpg`;
}

export function buildIgdbScreenshotUrl(imageId?: string): string | undefined {
  if (!imageId) return undefined;
  return `https://images.igdb.com/igdb/image/upload/t_screenshot_big/${imageId}.jpg`;
}

export function mapRawIgdbGame(raw: RawIgdbGame): GameEntry | null {
  if (!raw.id || !raw.name || !raw.first_release_date) return null;

  const year = new Date(raw.first_release_date * 1000).getUTCFullYear();
  if (year < 1975 || year > 2026) return null;

  const companies = raw.involved_companies ?? [];
  const developer =
    companies.find((c) => c.developer && c.company?.name)?.company?.name ??
    companies.find((c) => c.company?.name)?.company?.name;
  const publisher =
    companies.find((c) => c.publisher && c.company?.name)?.company?.name ?? developer;

  if (!developer || !publisher) return null;

  const genres = Array.from(
    new Set(
      (raw.genres ?? [])
        .map((g) => (g.name ? mapIgdbGenre(g.name) : null))
        .filter((g): g is string => Boolean(g)),
    ),
  ).slice(0, 3);

  const themes = (raw.themes ?? []).map((t) => t.name?.toLowerCase() ?? '');
  if (themes.some((t) => t.includes('open world')) && !genres.includes('Open World')) {
    genres.push('Open World');
  }
  if (themes.some((t) => t.includes('horror')) && !genres.includes('Horror')) {
    genres.push('Horror');
  }
  if (themes.some((t) => t.includes('survival')) && !genres.includes('Survival')) {
    genres.push('Survival');
  }
  if (themes.some((t) => t.includes('stealth')) && !genres.includes('Stealth')) {
    genres.push('Stealth');
  }

  if (genres.length === 0) return null;

  const platforms = Array.from(
    new Set(
      (raw.platforms ?? [])
        .map((p) => (p.name ? mapIgdbPlatform(p.name) : null))
        .filter((p): p is string => Boolean(p)),
    ),
  );
  if (platforms.length === 0) return null;

  const rawScore = raw.aggregated_rating ?? raw.total_rating;
  if (typeof rawScore !== 'number' || Number.isNaN(rawScore)) return null;
  const metacritic = Math.min(99, Math.max(50, Math.round(rawScore)));

  const perspective = mapIgdbPerspective(
    (raw.player_perspectives ?? []).map((p) => p.name ?? ''),
  );
  const mode = mapIgdbPlayMode((raw.game_modes ?? []).map((m) => m.name ?? ''));
  const franchise = raw.franchises?.[0]?.name ?? 'Standalone';
  const setting = raw.themes?.[0]?.name ?? genres[0];

  const slug = raw.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return {
    id: `igdb-${raw.id}-${slug.slice(0, 32)}`,
    igdbId: raw.id,
    title: raw.name.trim(),
    year,
    developer,
    publisher,
    genres: genres.slice(0, 4),
    platforms,
    metacritic,
    perspective,
    mode,
    franchise,
    setting,
    coverUrl: buildIgdbCoverUrl(raw.cover?.image_id),
    screenshotUrl: buildIgdbScreenshotUrl(raw.screenshots?.[0]?.image_id),
    accentColor: ACCENT_PALETTE[raw.id % ACCENT_PALETTE.length],
    source: 'igdb',
  };
}

/**
 * Merges handcrafted curated games with synced IGDB games.
 * - If an IGDB entry matches a curated game by normalized title, it enriches the curated game
 *   with official coverUrl / screenshotUrl / igdbId while keeping handcrafted quotes & clues.
 * - Non-duplicate IGDB games are appended for Classic & Cover modes.
 */
export function mergeCatalogs(
  curated: GameEntry[],
  igdbGames: GameEntry[],
): GameEntry[] {
  const igdbByTitle = new Map<string, GameEntry>();
  for (const g of igdbGames) {
    const key = normalizeTitleKey(g.title);
    if (key && !igdbByTitle.has(key)) {
      igdbByTitle.set(key, g);
    }
  }

  const seenTitles = new Set<string>();
  const merged: GameEntry[] = curated.map((c) => {
    const key = normalizeTitleKey(c.title);
    seenTitles.add(key);
    const match = igdbByTitle.get(key);
    if (!match) {
      return { ...c, source: 'curated' };
    }
    return {
      ...c,
      source: 'curated',
      coverUrl: c.coverUrl ?? match.coverUrl,
      screenshotUrl: c.screenshotUrl ?? match.screenshotUrl,
      igdbId: c.igdbId ?? match.igdbId,
    };
  });

  for (const g of igdbGames) {
    const key = normalizeTitleKey(g.title);
    if (!key || seenTitles.has(key)) continue;
    seenTitles.add(key);
    merged.push({ ...g, source: 'igdb' });
  }

  return merged;
}
