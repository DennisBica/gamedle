import { ArrowDown, ArrowUp, Check, Lock, ShieldAlert, Unlock, X } from 'lucide-react';
import { GameEntry, GameRoundStatus } from '../types/game';
import { compareGuess } from '../logic/compare';

interface DossierBoardProps {
  guesses: GameEntry[];
  target: GameEntry;
  status: GameRoundStatus;
}

export function DossierBoard({ guesses, target, status }: DossierBoardProps) {
  const wrongCount = guesses.filter((g) => g.id !== target.id).length;
  const finished = status !== 'playing';
  const revealedCount = finished ? 5 : Math.min(5, 1 + wrongCount);
  const newestFirst = [...guesses].reverse();

  return (
    <div className="space-y-4">
      {/* Classified Dossier Card */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#111827]/95 p-5 shadow-xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-sm font-bold tracking-wider text-white uppercase">
              Classified Game Dossier
            </h2>
          </div>
          <span className="font-mono-num rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
            {revealedCount}/5 Declassified
          </span>
        </div>

        <div className="space-y-2.5">
          {(target.clues ?? []).map((clue, idx) => {
            const isRevealed = idx < revealedCount;
            return (
              <div
                key={idx}
                className={`rounded-xl border px-3.5 py-3 transition ${
                  isRevealed
                    ? 'animate-unredact border-slate-700/80 bg-slate-900/90'
                    : 'border-slate-800/60 bg-slate-950/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`font-mono-num mt-0.5 inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                      isRevealed
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {isRevealed ? (
                      <Unlock className="h-2.5 w-2.5" />
                    ) : (
                      <Lock className="h-2.5 w-2.5" />
                    )}
                    INTEL 0{idx + 1}
                  </span>
                  {isRevealed ? (
                    <p className="text-sm leading-relaxed text-slate-100">{clue}</p>
                  ) : (
                    <p className="select-none text-xs italic text-slate-500">
                      [REDACTED — Declassifies after {idx} wrong{' '}
                      {idx === 1 ? 'guess' : 'guesses'}]
                    </p>
                  )}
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
                      className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 font-mono-num font-medium ${
                        comp.metacritic.status === 'correct'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : comp.metacritic.status === 'partial'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      Score {g.metacritic}
                      {comp.metacritic.direction === 'up' && <ArrowUp className="h-3 w-3" />}
                      {comp.metacritic.direction === 'down' && <ArrowDown className="h-3 w-3" />}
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
                        ? comp.genres.matched.join(', ')
                        : 'No genre match'}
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
