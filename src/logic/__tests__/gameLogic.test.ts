import { describe, expect, it } from 'vitest';
import { GAMES } from '../../data/games';
import {
  buildShareText,
  compareGuess,
  computeDeductionSummary,
  formatMaskedTitle,
} from '../compare';
import { getDailyTargets, getLocalDateKey, getPuzzleNumber } from '../daily';
import { mapRawIgdbGame, mergeCatalogs, RawIgdbGame } from '../igdbMapper';

describe('GAMES dataset integrity', () => {
  it('contains 140 unique curated games with valid metadata and no title leaks', () => {
    expect(GAMES.length).toBe(140);

    const ids = new Set<string>();
    const titles = new Set<string>();

    for (const game of GAMES) {
      expect(ids.has(game.id)).toBe(false);
      ids.add(game.id);

      expect(titles.has(game.title)).toBe(false);
      titles.add(game.title);

      expect(game.year).toBeGreaterThanOrEqual(1975);
      expect(game.year).toBeLessThanOrEqual(2026);
      expect(game.metacritic).toBeGreaterThanOrEqual(65);
      expect(game.metacritic).toBeLessThanOrEqual(100);
      expect(game.genres.length).toBeGreaterThanOrEqual(1);
      expect(game.platforms.length).toBeGreaterThanOrEqual(1);
      expect(game.quote?.trim().length).toBeGreaterThan(0);
      expect(game.quoteSpeaker?.trim().length).toBeGreaterThan(0);
      expect(game.clues).toHaveLength(5);

      const titleClean = game.title.replace(/\s*\(\d{4}\)$/, '').toLowerCase();
      const leakCheckText = [game.quote ?? '', ...(game.clues ?? [])]
        .join(' ')
        .toLowerCase();
      expect(
        leakCheckText.includes(titleClean),
        `Title leak detected in "${game.title}"`,
      ).toBe(false);
    }
  });
});

describe('IGDB mapper and catalog merge', () => {
  const sampleRaw: RawIgdbGame = {
    id: 119133,
    name: 'Elden Ring',
    first_release_date: 1645747200, // 2022-02-25
    aggregated_rating: 95.8,
    cover: { image_id: 'co4jni' },
    screenshots: [{ image_id: 'sc1234' }],
    genres: [{ name: 'Role-playing (RPG)' }, { name: 'Adventure' }],
    themes: [{ name: 'Fantasy' }, { name: 'Open world' }],
    platforms: [{ name: 'PC (Microsoft Windows)' }, { name: 'PlayStation 5' }],
    player_perspectives: [{ name: 'Third person' }],
    game_modes: [{ name: 'Single player' }, { name: 'Co-operative' }],
    franchises: [{ name: 'Elden Ring' }],
    involved_companies: [
      { developer: true, publisher: false, company: { name: 'FromSoftware' } },
      { developer: false, publisher: true, company: { name: 'Bandai Namco' } },
    ],
  };

  const brandNewRaw: RawIgdbGame = {
    id: 999999,
    name: 'Chrono Cross',
    first_release_date: 942883200, // 1999-11-18
    total_rating: 91.2,
    cover: { image_id: 'co9999' },
    genres: [{ name: 'Role-playing (RPG)' }],
    platforms: [{ name: 'PlayStation' }],
    player_perspectives: [{ name: 'Isometric' }],
    game_modes: [{ name: 'Single player' }],
    involved_companies: [
      { developer: true, publisher: true, company: { name: 'Square' } },
    ],
  };

  it('maps valid IGDB game payloads into normalized GameEntry objects', () => {
    const mapped = mapRawIgdbGame(sampleRaw);
    expect(mapped).not.toBeNull();
    expect(mapped!.year).toBe(2022);
    expect(mapped!.metacritic).toBe(96);
    expect(mapped!.developer).toBe('FromSoftware');
    expect(mapped!.publisher).toBe('Bandai Namco');
    expect(mapped!.genres).toContain('RPG');
    expect(mapped!.genres).toContain('Open World');
    expect(mapped!.platforms).toEqual(['PC', 'PlayStation']);
    expect(mapped!.perspective).toBe('Third-Person');
    expect(mapped!.mode).toBe('Both');
    expect(mapped!.coverUrl).toBe(
      'https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg',
    );
  });

  it('rejects incomplete IGDB payloads cleanly', () => {
    expect(mapRawIgdbGame({ id: 1, name: 'No Date' })).toBeNull();
    expect(
      mapRawIgdbGame({
        id: 2,
        name: 'No Rating',
        first_release_date: 1645747200,
        genres: [{ name: 'Adventure' }],
        platforms: [{ name: 'PC' }],
        involved_companies: [{ developer: true, company: { name: 'Test' } }],
      }),
    ).toBeNull();
  });

  it('merges curated and IGDB catalogs without duplicating titles', () => {
    const mappedExisting = mapRawIgdbGame(sampleRaw)!;
    const mappedNew = mapRawIgdbGame(brandNewRaw)!;
    const merged = mergeCatalogs(GAMES, [mappedExisting, mappedNew]);

    // 140 curated + 1 brand new IGDB entry (Elden Ring deduplicated & enriched)
    expect(merged.length).toBe(GAMES.length + 1);

    const elden = merged.find((g) => g.id === 'elden-ring')!;
    expect(elden.coverUrl).toBe(
      'https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg',
    );
    expect(elden.quote).toBeTruthy();
    expect(elden.clues).toHaveLength(5);

    const chronoCross = merged.find((g) => g.title === 'Chrono Cross');
    expect(chronoCross).toBeDefined();
    expect(chronoCross!.source).toBe('igdb');
  });
});

describe('Daily deterministic engine (4 modes)', () => {
  it('returns 4 distinct games per day and is deterministic across 100 days', () => {
    for (let i = 0; i < 100; i++) {
      const date = new Date(2026, 0, 1 + i);
      const key = getLocalDateKey(date);
      const first = getDailyTargets(key, GAMES);
      const second = getDailyTargets(key, GAMES);

      expect(first.classic.id).toBe(second.classic.id);
      expect(first.cover.id).toBe(second.cover.id);
      expect(first.quote.id).toBe(second.quote.id);
      expect(first.dossier.id).toBe(second.dossier.id);

      const distinct = new Set([
        first.classic.id,
        first.cover.id,
        first.quote.id,
        first.dossier.id,
      ]);
      expect(distinct.size).toBe(4);
    }
  });

  it('computes 1-indexed puzzle numbers from epoch', () => {
    expect(getPuzzleNumber('2026-01-01')).toBe(1);
    expect(getPuzzleNumber('2026-01-10')).toBe(10);
  });
});

describe('Comparison & helper logic', () => {
  const target = GAMES.find((g) => g.id === 'portal-2')!;
  const portal1 = GAMES.find((g) => g.id === 'portal-1')!;
  const eldenRing = GAMES.find((g) => g.id === 'elden-ring')!;

  it('marks exact matches cleanly', () => {
    const res = compareGuess(target, target);
    expect(res.isExactWin).toBe(true);
    expect(res.year.status).toBe('correct');
    expect(res.year.direction).toBe('none');
    expect(res.developer.status).toBe('correct');
    expect(res.genres.status).toBe('correct');
    expect(res.platforms.status).toBe('correct');
    expect(res.metacritic.status).toBe('correct');
    expect(res.perspective.status).toBe('correct');
    expect(res.mode.status).toBe('correct');
  });

  it('handles partial matches, directional arrows, and Both mode overlap', () => {
    const res = compareGuess(portal1, target);
    expect(res.isExactWin).toBe(false);
    expect(res.year.status).toBe('wrong');
    expect(res.year.direction).toBe('up');
    expect(res.developer.status).toBe('correct');
    expect(res.genres.status).toBe('partial');
    expect(res.genres.matched).toContain('Puzzle');
    expect(res.platforms.status).toBe('correct');
    expect(res.metacritic.status).toBe('wrong');
    expect(res.metacritic.direction).toBe('up');
    expect(res.mode.status).toBe('partial');

    const erVsTarget = compareGuess(eldenRing, target);
    expect(erVsTarget.year.direction).toBe('down');
    expect(erVsTarget.metacritic.status).toBe('partial');
    expect(erVsTarget.metacritic.direction).toBe('down');
  });

  it('computes live deduction bounds', () => {
    const comp = compareGuess(portal1, target);
    const summary = computeDeductionSummary([comp], target);
    expect(summary.yearMin).toBe(2008);
    expect(summary.confirmedDeveloper).toBe('Valve');
    expect(summary.confirmedPerspective).toBe('First-Person');
  });

  it('masks titles safely and formats share text for Classic and Cover modes', () => {
    expect(formatMaskedTitle('Portal 2')).toBe('P _ _ _ _ _   2');

    const classicShare = buildShareText('classic', 42, [portal1, target], target, true, 8);
    expect(classicShare).toContain('GAMEDLE #42 (Classic) 2/8');
    expect(classicShare).toContain('🟩🟩🟩🟩🟩🟩🟩');

    const coverShare = buildShareText('cover', 42, [portal1, target], target, true, 6);
    expect(coverShare).toContain('GAMEDLE #42 (Cover) 2/6');
    expect(coverShare).toContain('⬛🟩');
  });
});
