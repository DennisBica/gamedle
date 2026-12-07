#!/usr/bin/env node
/**
 * GAMEDLE IGDB Catalog Sync Script
 *
 * Fetches popular, well-rated video games + official cover art & screenshots
 * from the IGDB v4 API (via Twitch OAuth2 client_credentials) and saves them
 * to src/data/igdb-games.json.
 *
 * Usage:
 *   1. Copy .env.example to .env and fill in IGDB_CLIENT_ID & IGDB_CLIENT_SECRET
 *   2. Run: npm run sync:igdb
 *   Optional flags:
 *     npm run sync:igdb -- --limit=600 --min-ratings=60
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');
const OUTPUT_PATH = path.join(ROOT_DIR, 'src', 'data', 'igdb-games.json');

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

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line
      .slice(eqIndex + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function parseCliArgs(argv) {
  let limit = 500;
  let minRatings = 50;

  for (const arg of argv) {
    if (arg.startsWith('--limit=')) {
      const parsed = Number(arg.slice('--limit='.length));
      if (Number.isFinite(parsed) && parsed > 0) limit = Math.min(2000, Math.floor(parsed));
    } else if (arg.startsWith('--min-ratings=')) {
      const parsed = Number(arg.slice('--min-ratings='.length));
      if (Number.isFinite(parsed) && parsed >= 0) minRatings = Math.floor(parsed);
    }
  }
  return { limit, minRatings };
}

function mapIgdbGenre(name) {
  const n = name.toLowerCase();
  if (n.includes('role-playing') || n === 'rpg') return 'RPG';
  if (n.includes('shooter')) return 'Shooter';
  if (n.includes('platform')) return 'Platformer';
  if (n.includes('adventure')) return 'Adventure';
  if (
    n.includes('strategy') ||
    n.includes('tactical') ||
    n.includes('turn-based') ||
    n.includes('real time strategy')
  ) {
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

function mapIgdbPlatform(name) {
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

function mapIgdbPerspective(names) {
  const lower = names.map((s) => s.toLowerCase());
  if (lower.some((s) => s.includes('first person'))) return 'First-Person';
  if (lower.some((s) => s.includes('third person'))) return 'Third-Person';
  if (lower.some((s) => s.includes('isometric'))) return 'Isometric';
  if (lower.some((s) => s.includes('side view'))) return 'Side-Scroller';
  if (lower.some((s) => s.includes('bird view') || s.includes('top-down'))) return 'Top-Down';
  return 'Fixed / Mixed';
}

function mapIgdbPlayMode(names) {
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

function mapRawIgdbGame(raw) {
  if (!raw?.id || !raw?.name || !raw?.first_release_date) return null;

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
        .map((g) => (g?.name ? mapIgdbGenre(g.name) : null))
        .filter(Boolean),
    ),
  ).slice(0, 3);

  const themes = (raw.themes ?? []).map((t) => (t?.name ?? '').toLowerCase());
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
        .map((p) => (p?.name ? mapIgdbPlatform(p.name) : null))
        .filter(Boolean),
    ),
  );
  if (platforms.length === 0) return null;

  const rawScore = raw.aggregated_rating ?? raw.total_rating;
  if (typeof rawScore !== 'number' || Number.isNaN(rawScore)) return null;
  const metacritic = Math.min(99, Math.max(50, Math.round(rawScore)));

  const perspective = mapIgdbPerspective(
    (raw.player_perspectives ?? []).map((p) => p?.name ?? ''),
  );
  const mode = mapIgdbPlayMode((raw.game_modes ?? []).map((m) => m?.name ?? ''));
  const franchise = raw.franchises?.[0]?.name ?? 'Standalone';
  const setting = raw.themes?.[0]?.name ?? genres[0];

  const slug = raw.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const coverUrl = raw.cover?.image_id
    ? `https://images.igdb.com/igdb/image/upload/t_cover_big/${raw.cover.image_id}.jpg`
    : undefined;
  const screenshotUrl = raw.screenshots?.[0]?.image_id
    ? `https://images.igdb.com/igdb/image/upload/t_screenshot_big/${raw.screenshots[0].image_id}.jpg`
    : undefined;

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
    coverUrl,
    screenshotUrl,
    accentColor: ACCENT_PALETTE[raw.id % ACCENT_PALETTE.length],
    source: 'igdb',
  };
}

async function fetchTwitchToken(clientId, clientSecret) {
  const url = new URL('https://id.twitch.tv/oauth2/token');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('client_secret', clientSecret);
  url.searchParams.set('grant_type', 'client_credentials');

  const res = await fetch(url, { method: 'POST' });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Twitch OAuth failed (${res.status}): ${body}`);
  }
  const data = await res.json();
  if (!data.access_token) {
    throw new Error('Twitch OAuth response did not include an access_token.');
  }
  return data.access_token;
}

async function fetchIgdbPage(clientId, token, limit, offset, minRatings) {
  const query = [
    'fields id, name, first_release_date, total_rating, total_rating_count, aggregated_rating,',
    '  cover.image_id, screenshots.image_id, genres.name, platforms.name,',
    '  player_perspectives.name, game_modes.name, franchises.name, themes.name,',
    '  involved_companies.developer, involved_companies.publisher, involved_companies.company.name;',
    `where total_rating_count >= ${minRatings} & version_parent = null & cover != null & first_release_date != null & game_type = (0,8,9);`,
    'sort total_rating_count desc;',
    `limit ${limit};`,
    `offset ${offset};`,
  ].join('\n');

  const res = await fetch('https://api.igdb.com/v4/games', {
    method: 'POST',
    headers: {
      'Client-ID': clientId,
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'text/plain',
    },
    body: query,
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`IGDB query failed (${res.status}): ${body}`);
  }
  return res.json();
}

async function main() {
  loadDotEnv(ENV_PATH);

  const clientId = process.env.IGDB_CLIENT_ID;
  const clientSecret = process.env.IGDB_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.error('\nMissing IGDB credentials (IGDB_CLIENT_ID / IGDB_CLIENT_SECRET).');
    console.error('Setup steps:');
    console.error('  1. Register a free app at https://dev.twitch.tv/console');
    console.error('  2. Copy .env.example -> .env and set IGDB_CLIENT_ID & IGDB_CLIENT_SECRET');
    console.error('  3. Run: npm run sync:igdb\n');
    process.exit(1);
  }

  const { limit, minRatings } = parseCliArgs(process.argv.slice(2));
  console.log(`Authenticating with Twitch for IGDB (target limit=${limit}, minRatings=${minRatings})...`);
  const token = await fetchTwitchToken(clientId, clientSecret);

  const pageSize = 500;
  const rawGames = [];

  for (let offset = 0; offset < limit; offset += pageSize) {
    const batchLimit = Math.min(pageSize, limit - offset);
    console.log(`Fetching IGDB games ${offset + 1}..${offset + batchLimit}...`);
    const page = await fetchIgdbPage(clientId, token, batchLimit, offset, minRatings);
    rawGames.push(...page);
    if (page.length < batchLimit) break;
    // Respect IGDB's 4 requests/sec limit
    await new Promise((r) => setTimeout(r, 300));
  }

  const mapped = [];
  const seenTitles = new Set();
  for (const raw of rawGames) {
    const entry = mapRawIgdbGame(raw);
    if (!entry) continue;
    const key = entry.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (seenTitles.has(key)) continue;
    seenTitles.add(key);
    mapped.push(entry);
  }

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(mapped, null, 2) + '\n', 'utf8');
  console.log(`\nSaved ${mapped.length} normalized IGDB games to ${path.relative(ROOT_DIR, OUTPUT_PATH)}`);
  console.log('Restart or reload `npm run dev` to play with the expanded IGDB catalog & official cover art!');
}

main().catch((err) => {
  console.error('\nIGDB sync failed:', err.message);
  process.exit(1);
});
