import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Lock,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  Direction,
  GameEntry,
  GameRoundStatus,
  GuessComparison,
  TileStatus,
} from '../types/game';
import { computeDeductionSummary } from '../logic/compare';

interface ClassicBoardProps {
  guesses: GameEntry[];
  comparisons: GuessComparison[];
  target: GameEntry;
  status: GameRoundStatus;
  lastAnimatedGuessId: string | null;
}

const TILE_STYLES: Record<TileStatus, string> = {
  correct:
    'border-emerald-400/50 bg-emerald-500/20 text-emerald-100 shadow-inner shadow-emerald-950/30',
  partial:
    'border-amber-400/50 bg-amber-500/18 text-amber-100 shadow-inner shadow-amber-950/30',
  wrong: 'border-slate-700/70 bg-slate-800/75 text-slate-300',
};

function DirectionBadge({ direction, labelUp, labelDown }: {
  direction: Direction;
  labelUp: string;
  labelDown: string;
}) {
  if (direction === 'none') return null;
  return (
    <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-semibold tracking-wide opacity-90">
      {direction === 'up' ? (
        <>
          <ArrowUp className="h-3 w-3" />
          <span>{labelUp}</span>
        </>
      ) : (
        <>
          <ArrowDown className="h-3 w-3" />
          <span>{labelDown}</span>
        </>
      )}
    </span>
  );
}

export function ClassicBoard({
  guesses,
  comparisons,
  target,
  status,
  lastAnimatedGuessId,
}: ClassicBoardProps) {
  const [hint1Open, setHint1Open] = useState(false);
  const [hint2Open, setHint2Open] = useState(false);
  const [intelOpen, setIntelOpen] = useState(true);

  const wrongCount = guesses.filter((g) => g.id !== target.id).length;
  const hint1Unlocked = wrongCount >= 3 || status !== 'playing';
  const hint2Unlocked = wrongCount >= 6 || status !== 'playing';

  const summary = computeDeductionSummary(comparisons, target);
  const newestFirst = [...comparisons].reverse();

  const yearBounds =
    summary.exactYear !== null
      ? `${summary.exactYear}`
      : summary.yearMin !== null || summary.yearMax !== null
        ? `${summary.yearMin ?? '1980'} – ${summary.yearMax ?? '2025'}`
        : '1980 – 2025';

  const scoreBounds =
    summary.exactScore !== null
      ? `${summary.exactScore}`
      : summary.scoreMin !== null || summary.scoreMax !== null
        ? `${summary.scoreMin ?? '69'} – ${summary.scoreMax ?? '99'}`
        : '69 – 99';

  return (
    <div className="space-y-4">
      {/* Unlockable Spotle-style Hints */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={!hint1Unlocked}
          onClick={() => setHint1Open((v) => !v)}
          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
            hint1Unlocked
              ? 'border-amber-500/35 bg-amber-500/10 text-amber-100 hover:bg-amber-500/15'
              : 'cursor-not-allowed border-slate-800/80 bg-slate-900/45 text-slate-500'
          }`}
        >
          <div className="flex items-center gap-2">
            {hint1Unlocked ? (
              <Lightbulb className="h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <Lock className="h-3.5 w-3.5 shrink-0 text-slate-600" />
            )}
            <div>
              <div className="font-semibold">
                {hint1Unlocked ? 'Hint 1: Setting & Publisher' : 'Hint 1 unlocks at 3 misses'}
              </div>
              {hint1Unlocked && hint1Open && (
                <div className="mt-0.5 text-[11px] text-amber-200/90">
                  {target.setting} • Published by <strong>{target.publisher}</strong>
                </div>
              )}
            </div>
          </div>
          {hint1Unlocked && (
            <span className="ml-2 text-[10px] font-semibold uppercase text-amber-300">
              {hint1Open ? 'Hide' : 'Reveal'}
            </span>
          )}
        </button>

        <button
          type="button"
          disabled={!hint2Unlocked}
          onClick={() => setHint2Open((v) => !v)}
          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
            hint2Unlocked
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100 hover:bg-emerald-500/15'
              : 'cursor-not-allowed border-slate-800/80 bg-slate-900/45 text-slate-500'
          }`}
        >
          <div className="flex items-center gap-2">
            {hint2Unlocked ? (
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <Lock className="h-3.5 w-3.5 shrink-0 text-slate-600" />
            )}
            <div>
              <div className="font-semibold">
                {hint2Unlocked ? 'Hint 2: Field Intel & Initial' : 'Hint 2 unlocks at 6 misses'}
              </div>
              {hint2Unlocked && hint2Open && (
                <div className="mt-0.5 text-[11px] text-emerald-200/90">
                  Starts with <strong>&ldquo;{target.title[0]}&rdquo;</strong> •{' '}
                  {target.clues?.[0] ?? `Franchise: ${target.franchise}`}
                </div>
              )}
            </div>
          </div>
          {hint2Unlocked && (
            <span className="ml-2 text-[10px] font-semibold uppercase text-emerald-300">
              {hint2Open ? 'Hide' : 'Reveal'}
            </span>
          )}
        </button>
      </div>

      {/* Live Deduction Intel Strip */}
      {comparisons.length > 0 && (
        <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => setIntelOpen((v) => !v)}
            className="flex w-full items-center justify-between text-xs font-semibold text-slate-300"
          >
            <span>Deduced Intel Tracker</span>
            {intelOpen ? (
              <ChevronUp className="h-4 w-4 text-slate-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-500" />
            )}
          </button>

          {intelOpen && (
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
              <span className="rounded-md border border-slate-700/70 bg-slate-800/80 px-2 py-1 text-slate-300">
                Year:{' '}
                <strong className="font-mono-num text-white">{yearBounds}</strong>
              </span>
              <span className="rounded-md border border-slate-700/70 bg-slate-800/80 px-2 py-1 text-slate-300">
                Score:{' '}
                <strong className="font-mono-num text-white">{scoreBounds}</strong>
              </span>
              {summary.confirmedDeveloper ? (
                <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-emerald-200">
                  Studio: <strong>{summary.confirmedDeveloper}</strong>
                </span>
              ) : summary.confirmedPublisher ? (
                <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-amber-200">
                  Publisher: <strong>{summary.confirmedPublisher}</strong>
                </span>
              ) : null}
              {summary.confirmedPerspective && (
                <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-emerald-200">
                  View: <strong>{summary.confirmedPerspective}</strong>
                </span>
              )}
              {summary.confirmedMode && (
                <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-emerald-200">
                  Mode: <strong>{summary.confirmedMode}</strong>
                </span>
              )}
              {summary.confirmedGenres.length > 0 && (
                <span className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-amber-200">
                  Genres: <strong>{summary.confirmedGenres.join(', ')}</strong>
                </span>
              )}
              {summary.confirmedPlatforms.length > 0 && (
                <span className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-amber-200">
                  Platforms: <strong>{summary.confirmedPlatforms.join(', ')}</strong>
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Empty prompt */}
      {comparisons.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/35 px-6 py-10 text-center">
          <p className="font-display text-base font-semibold text-slate-200">
            Make your opening guess
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
            Every guess flips 7 attribute tiles. <span className="text-emerald-400">Green</span>{' '}
            is exact, <span className="text-amber-400">Gold</span> is close (±3 yrs/score, same
            publisher, or shared genres/platforms), and arrows point toward the target.
          </p>
        </div>
      )}

      {/* Guess Cards */}
      <div className="space-y-3">
        {newestFirst.map((comp, revIdx) => {
          const guessNumber = comparisons.length - revIdx;
          const shouldFlip = comp.guess.id === lastAnimatedGuessId;
          const matchedGenreSet = new Set(comp.genres.matched);
          const matchedPlatformSet = new Set(comp.platforms.matched);

          const tiles = [
            {
              key: 'year',
              label: 'Year',
              status: comp.year.status,
              content: (
                <div className="flex flex-col items-center">
                  <span className="font-mono-num text-sm font-bold">{comp.guess.year}</span>
                  <DirectionBadge
                    direction={comp.year.direction}
                    labelUp="Newer"
                    labelDown="Older"
                  />
                </div>
              ),
            },
            {
              key: 'developer',
              label: 'Studio',
              status: comp.developer.status,
              content: (
                <div className="flex flex-col items-center">
                  <span className="line-clamp-2 text-xs font-semibold leading-tight">
                    {comp.guess.developer}
                  </span>
                  {comp.developer.status === 'partial' && (
                    <span className="mt-0.5 text-[10px] font-medium opacity-90">
                      Same Pub
                    </span>
                  )}
                </div>
              ),
            },
            {
              key: 'genres',
              label: 'Genres',
              status: comp.genres.status,
              content: (
                <div className="flex flex-wrap justify-center gap-1">
                  {comp.guess.genres.map((g) => (
                    <span
                      key={g}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium leading-tight ${
                        matchedGenreSet.has(g)
                          ? 'bg-emerald-400/20 text-white ring-1 ring-emerald-300/40'
                          : 'bg-black/20 text-slate-300'
                      }`}
                    >
                      {g}
                    </span>
                  ))}
                </div>
              ),
            },
            {
              key: 'platforms',
              label: 'Platforms',
              status: comp.platforms.status,
              content: (
                <div className="flex flex-wrap justify-center gap-1">
                  {comp.guess.platforms.map((p) => (
                    <span
                      key={p}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium leading-tight ${
                        matchedPlatformSet.has(p)
                          ? 'bg-emerald-400/20 text-white ring-1 ring-emerald-300/40'
                          : 'bg-black/20 text-slate-300'
                      }`}
                    >
                      {p}
                    </span>
                  ))}
                </div>
              ),
            },
            {
              key: 'metacritic',
              label: 'Metascore',
              status: comp.metacritic.status,
              content: (
                <div className="flex flex-col items-center">
                  <span className="font-mono-num text-sm font-bold">
                    {comp.guess.metacritic}
                  </span>
                  <DirectionBadge
                    direction={comp.metacritic.direction}
                    labelUp="Higher"
                    labelDown="Lower"
                  />
                </div>
              ),
            },
            {
              key: 'perspective',
              label: 'View',
              status: comp.perspective.status,
              content: (
                <span className="text-xs font-semibold leading-tight">
                  {comp.guess.perspective}
                </span>
              ),
            },
            {
              key: 'mode',
              label: 'Mode',
              status: comp.mode.status,
              content: (
                <span className="text-xs font-semibold leading-tight">
                  {comp.guess.mode}
                </span>
              ),
            },
          ];

          return (
            <div
              key={comp.guess.id}
              className={`rounded-2xl border p-3 sm:p-4 ${
                comp.isExactWin
                  ? 'border-emerald-500/60 bg-emerald-950/20 shadow-lg shadow-emerald-950/30'
                  : 'border-slate-800/90 bg-[#111827]/90'
              } ${shouldFlip ? 'animate-card-in' : ''}`}
            >
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-num rounded-md bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-slate-400">
                    #{guessNumber}
                  </span>
                  <h3 className="font-display truncate text-sm font-bold text-white sm:text-base">
                    {comp.guess.title}
                  </h3>
                </div>
                {comp.isExactWin && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    <Trophy className="h-3 w-3" />
                    Exact Match
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
                {tiles.map((tile, idx) => (
                  <div
                    key={tile.key}
                    style={
                      shouldFlip
                        ? { animationDelay: `${idx * 80}ms` }
                        : undefined
                    }
                    className={`flex min-h-[66px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center ${
                      TILE_STYLES[tile.status]
                    } ${shouldFlip ? 'animate-tile-flip' : ''}`}
                  >
                    <span className="mb-1 text-[9px] font-bold tracking-wider uppercase opacity-70">
                      {tile.label}
                    </span>
                    {tile.content}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
