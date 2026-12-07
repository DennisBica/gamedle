import {
  DeductionSummary,
  Direction,
  GameEntry,
  GameModeId,
  GuessComparison,
  PlayMode,
  TileStatus,
} from '../types/game';

function compareSet(guessItems: string[], targetItems: string[]): { status: TileStatus; matched: string[] } {
  const targetSet = new Set(targetItems);
  const matched = guessItems.filter((item) => targetSet.has(item));
  const exact =
    matched.length === targetItems.length && guessItems.length === targetItems.length;

  if (exact) {
    return { status: 'correct', matched };
  }
  if (matched.length > 0) {
    return { status: 'partial', matched };
  }
  return { status: 'wrong', matched: [] };
}

function compareNumber(
  guessValue: number,
  targetValue: number,
  closeTolerance: number,
): { status: TileStatus; direction: Direction } {
  if (guessValue === targetValue) {
    return { status: 'correct', direction: 'none' };
  }
  const direction: Direction = targetValue > guessValue ? 'up' : 'down';
  const status: TileStatus =
    Math.abs(guessValue - targetValue) <= closeTolerance ? 'partial' : 'wrong';
  return { status, direction };
}

function comparePlayMode(guessMode: PlayMode, targetMode: PlayMode): TileStatus {
  if (guessMode === targetMode) return 'correct';
  if (guessMode === 'Both' || targetMode === 'Both') return 'partial';
  return 'wrong';
}

export function compareGuess(guess: GameEntry, target: GameEntry): GuessComparison {
  const year = compareNumber(guess.year, target.year, 3);
  const metacritic = compareNumber(guess.metacritic, target.metacritic, 3);
  const genres = compareSet(guess.genres, target.genres);
  const platforms = compareSet(guess.platforms, target.platforms);

  const sameDeveloper = guess.developer === target.developer;
  const samePublisher = guess.publisher === target.publisher;
  const developerStatus: TileStatus = sameDeveloper
    ? 'correct'
    : samePublisher
      ? 'partial'
      : 'wrong';

  return {
    guess,
    isExactWin: guess.id === target.id,
    year,
    developer: {
      status: developerStatus,
      samePublisher,
    },
    genres,
    platforms,
    metacritic,
    perspective: {
      status: guess.perspective === target.perspective ? 'correct' : 'wrong',
    },
    mode: {
      status: comparePlayMode(guess.mode, target.mode),
    },
  };
}

export function computeDeductionSummary(
  comparisons: GuessComparison[],
  target: GameEntry,
): DeductionSummary {
  let yearMin: number | null = null;
  let yearMax: number | null = null;
  let exactYear: number | null = null;
  let scoreMin: number | null = null;
  let scoreMax: number | null = null;
  let exactScore: number | null = null;
  let confirmedDeveloper: string | null = null;
  let confirmedPublisher: string | null = null;
  let confirmedPerspective: GameEntry['perspective'] | null = null;
  let confirmedMode: PlayMode | null = null;
  const genreSet = new Set<string>();
  const platformSet = new Set<string>();

  for (const c of comparisons) {
    if (c.year.status === 'correct') {
      exactYear = c.guess.year;
    } else if (c.year.direction === 'up') {
      yearMin = yearMin === null ? c.guess.year + 1 : Math.max(yearMin, c.guess.year + 1);
    } else if (c.year.direction === 'down') {
      yearMax = yearMax === null ? c.guess.year - 1 : Math.min(yearMax, c.guess.year - 1);
    }

    if (c.metacritic.status === 'correct') {
      exactScore = c.guess.metacritic;
    } else if (c.metacritic.direction === 'up') {
      scoreMin =
        scoreMin === null ? c.guess.metacritic + 1 : Math.max(scoreMin, c.guess.metacritic + 1);
    } else if (c.metacritic.direction === 'down') {
      scoreMax =
        scoreMax === null ? c.guess.metacritic - 1 : Math.min(scoreMax, c.guess.metacritic - 1);
    }

    if (c.developer.status === 'correct') {
      confirmedDeveloper = target.developer;
      confirmedPublisher = target.publisher;
    } else if (c.developer.status === 'partial') {
      confirmedPublisher = target.publisher;
    }

    if (c.perspective.status === 'correct') {
      confirmedPerspective = target.perspective;
    }

    if (c.mode.status === 'correct') {
      confirmedMode = target.mode;
    }

    for (const g of c.genres.matched) genreSet.add(g);
    for (const p of c.platforms.matched) platformSet.add(p);
  }

  return {
    yearMin,
    yearMax,
    exactYear,
    scoreMin,
    scoreMax,
    exactScore,
    confirmedDeveloper,
    confirmedPublisher,
    confirmedPerspective,
    confirmedMode,
    confirmedGenres: Array.from(genreSet),
    confirmedPlatforms: Array.from(platformSet),
  };
}

/**
 * Formats a spoiler-safe title pattern showing first letter of each alphanumeric word and punctuation.
 */
export function formatMaskedTitle(title: string): string {
  return title
    .split(' ')
    .map((word) => {
      let revealedFirst = false;
      return Array.from(word)
        .map((ch) => {
          if (/[a-zA-Z0-9]/.test(ch)) {
            if (!revealedFirst) {
              revealedFirst = true;
              return ch;
            }
            return '_';
          }
          return ch;
        })
        .join(' ');
    })
    .join('   ');
}

const TILE_EMOJI: Record<TileStatus, string> = {
  correct: '🟩',
  partial: '🟨',
  wrong: '⬛',
};

export function buildShareText(
  mode: GameModeId,
  puzzleNumber: number | null,
  guesses: GameEntry[],
  target: GameEntry,
  won: boolean,
  maxGuesses: number,
): string {
  const modeLabel =
    mode === 'classic'
      ? 'Classic'
      : mode === 'cover'
        ? 'Cover'
        : mode === 'quote'
          ? 'Quote'
          : 'Dossier';
  const headerPrefix =
    puzzleNumber !== null ? `GAMEDLE #${puzzleNumber}` : 'GAMEDLE Unlimited';
  const score = won ? `${guesses.length}/${maxGuesses}` : `X/${maxGuesses}`;

  if (mode === 'classic') {
    const rows = guesses.map((g) => {
      const c = compareGuess(g, target);
      return [
        TILE_EMOJI[c.year.status],
        TILE_EMOJI[c.developer.status],
        TILE_EMOJI[c.genres.status],
        TILE_EMOJI[c.platforms.status],
        TILE_EMOJI[c.metacritic.status],
        TILE_EMOJI[c.perspective.status],
        TILE_EMOJI[c.mode.status],
      ].join('');
    });
    return `${headerPrefix} (${modeLabel}) ${score}\n\n${rows.join('\n')}`;
  }

  const pills = guesses
    .map((g) => (g.id === target.id ? '🟩' : '⬛'))
    .join('');
  return `${headerPrefix} (${modeLabel}) ${score}\n${pills}`;
}
