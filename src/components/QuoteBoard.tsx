import { ArrowDown, ArrowUp, Check, Lock, Quote, X } from 'lucide-react';
import { GameEntry, GameRoundStatus } from '../types/game';
import { compareGuess, formatMaskedTitle } from '../logic/compare';

interface QuoteBoardProps {
  guesses: GameEntry[];
  target: GameEntry;
  status: GameRoundStatus;
}

export function QuoteBoard({ guesses, target, status }: QuoteBoardProps) {
  const wrongCount = guesses.filter((g) => g.id !== target.id).length;
  const finished = status !== 'playing';
  const decade = `${Math.floor(target.year / 10) * 10}s`;

  const progressiveClues = [
    {
      threshold: 1,
      label: 'Era & Genre',
      value: `${decade} • ${target.genres[0]}`,
    },
    {
      threshold: 2,
      label: 'Speaker / Source',
      value: target.quoteSpeaker ?? 'In-Game Line',
    },
    {
      threshold: 3,
      label: 'Developer Studio',
      value: target.developer,
    },
    {
      threshold: 4,
      label: 'Title Pattern',
      value: formatMaskedTitle(target.title),
      mono: true,
    },
    {
      threshold: 5,
      label: 'Setting & Intel',
      value: `${target.setting}${target.clues?.[0] ? ` — ${target.clues[0]}` : ''}`,
    },
  ];

  const newestFirst = [...guesses].reverse();

  return (
    <div className="space-y-4">
      {/* Quote Card */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-gradient-to-br from-slate-900 via-[#111827] to-slate-900 p-6 shadow-xl">
        <div
          className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full opacity-15 blur-3xl"
          style={{ backgroundColor: target.accentColor }}
        />
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-emerald-400 uppercase">
          <Quote className="h-4 w-4" />
          <span>Identify the Game from this Iconic Line</span>
        </div>

        <blockquote className="font-display text-xl font-bold leading-snug text-white sm:text-2xl">
          &ldquo;{target.quote}&rdquo;
        </blockquote>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          {wrongCount >= 2 || finished ? (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-medium text-emerald-300">
              Spoken / Source: {target.quoteSpeaker}
            </span>
          ) : (
            <span className="rounded-full border border-slate-800 bg-slate-900/90 px-3 py-1 text-slate-500">
              Speaker reveals after 2 misses
            </span>
          )}
        </div>
      </div>

      {/* Progressive Clues */}
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-4">
        <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-slate-300">
          <span>Progressive Clues (auto-unlock on misses)</span>
          <span className="font-mono-num text-slate-400">
            {Math.min(finished ? 5 : wrongCount, 5)}/5 unlocked
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {progressiveClues.map((clue) => {
            const unlocked = wrongCount >= clue.threshold || finished;
            return (
              <div
                key={clue.label}
                className={`rounded-xl border px-3 py-2 text-xs ${
                  unlocked
                    ? 'animate-unredact border-slate-700/80 bg-slate-800/70 text-slate-100'
                    : 'border-slate-800/60 bg-slate-950/40 text-slate-500'
                } ${clue.threshold === 5 ? 'sm:col-span-2' : ''}`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold tracking-wider uppercase opacity-75">
                  <span>{clue.label}</span>
                  {!unlocked && (
                    <span className="inline-flex items-center gap-1">
                      <Lock className="h-2.5 w-2.5" />
                      {clue.threshold} {clue.threshold === 1 ? 'miss' : 'misses'}
                    </span>
                  )}
                </div>
                <div className={`mt-1 ${clue.mono ? 'font-mono-num text-[11px] tracking-wider' : 'font-medium'}`}>
                  {unlocked ? clue.value : '••••••••••••••••'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Guess History */}
      {newestFirst.length > 0 && (
        <div className="space-y-2">
          {newestFirst.map((g, revIdx) => {
            const comp = compareGuess(g, target);
            const guessNum = guesses.length - revIdx;
            return (
              <div
                key={g.id}
                className={`animate-card-in flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                  comp.isExactWin
                    ? 'border-emerald-500/50 bg-emerald-500/15'
                    : 'border-slate-800 bg-slate-900/75'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      comp.isExactWin
                        ? 'bg-emerald-500/25 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {comp.isExactWin ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                  </span>
                  <span className="font-mono-num text-xs text-slate-500">#{guessNum}</span>
                  <span className="font-display text-sm font-semibold text-white">{g.title}</span>
                </div>

                {!comp.isExactWin && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 font-mono-num font-medium ${
                        comp.year.status === 'correct'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : comp.year.status === 'partial'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {g.year}
                      {comp.year.direction === 'up' && <ArrowUp className="h-3 w-3" />}
                      {comp.year.direction === 'down' && <ArrowDown className="h-3 w-3" />}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-medium ${
                        comp.genres.status === 'correct'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : comp.genres.status === 'partial'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {comp.genres.matched.length > 0
                        ? `Genre: ${comp.genres.matched[0]}`
                        : 'Genre miss'}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-medium ${
                        comp.developer.status === 'correct'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : comp.developer.status === 'partial'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {comp.developer.status === 'correct'
                        ? 'Same Studio'
                        : comp.developer.status === 'partial'
                          ? 'Same Publisher'
                          : 'Diff Studio'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
