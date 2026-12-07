import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  Flame,
  Trophy,
  X,
} from 'lucide-react';
import { AllStats, DailyProgress, GameModeId } from '../types/game';
import {
  MODE_MAX_GUESSES,
  formatReadableDate,
  getPastDateKeys,
  getPuzzleNumber,
} from '../logic/daily';
import { CATALOG_META } from '../data/catalog';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalShell({ title, onClose, children }: ModalShellProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-modal-in max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#0f172a] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="font-display text-lg font-bold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalShell title="How to Play GAMEDLE" onClose={onClose}>
      <div className="space-y-4 text-xs leading-relaxed text-slate-300">
        <p>
          Guess a new mystery video game every day across <strong>four distinct modes</strong>,
          or switch to <strong>Unlimited</strong> anytime to practice endlessly.
        </p>

        <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
          <div className="font-display text-sm font-semibold text-white">
            1. Classic Mode (8 Guesses)
          </div>
          <p className="text-slate-400">
            Each guess flips 7 attribute tiles: Release Year, Studio, Genres, Platforms,
            Metascore, Camera View, and Play Mode.
          </p>
          <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 p-2 text-emerald-200">
              <div className="font-bold">Green</div>
              <div className="text-[11px] opacity-85">Exact attribute match</div>
            </div>
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/15 p-2 text-amber-200">
              <div className="font-bold">Gold (Close)</div>
              <div className="text-[11px] opacity-85">
                ±3 yrs/score, same publisher, or shared genre/platform
              </div>
            </div>
            <div className="rounded-lg border border-slate-700 bg-slate-800/80 p-2 text-slate-300">
              <div className="font-bold">Slate</div>
              <div className="text-[11px] opacity-85">No match</div>
            </div>
          </div>
          <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <ArrowUp className="h-3.5 w-3.5 text-emerald-400" /> Target is newer / higher
            </span>
            <span className="inline-flex items-center gap-1">
              <ArrowDown className="h-3.5 w-3.5 text-amber-400" /> Target is older / lower
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Free hints unlock after <strong>3</strong> and <strong>6</strong> misses without
            costing a guess.
          </p>
        </div>

        <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
          <div className="font-display text-sm font-semibold text-white">
            2. Cover Mode (6 Guesses)
          </div>
          <p className="text-slate-400">
            Identify the game from a heavily blurred, zoomed-in cover. Each wrong guess sharpens
            focus, restores color, zooms out, and unlocks Year, Genres, Studio, and Title hints.
          </p>
        </div>

        <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
          <div className="font-display text-sm font-semibold text-white">
            3. Quote Mode (6 Guesses)
          </div>
          <p className="text-slate-400">
            Identify the game from an iconic line or tagline. Each miss unlocks another clue
            (Era &amp; Genre, Speaker, Studio, Title Pattern, Setting).
          </p>
        </div>

        <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
          <div className="font-display text-sm font-semibold text-white">
            4. Dossier Mode (5 Guesses)
          </div>
          <p className="text-slate-400">
            Start with Intel 01 declassified. Each wrong guess un-redacts another clue toward
            the answer.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5 text-[11px] text-slate-400">
          <strong className="text-slate-200">Catalog:</strong> {CATALOG_META.totalCount} games
          ({CATALOG_META.curatedCount} curated
          {CATALOG_META.igdbSyncedCount > 0
            ? ` + ${CATALOG_META.igdbSyncedCount} IGDB synced, ${CATALOG_META.coverArtCount} official covers`
            : ' • run npm run sync:igdb with Twitch credentials to add 500+ IGDB games & official covers'}
          ).
        </div>
      </div>
    </ModalShell>
  );
}

export function StatsModal({
  stats,
  initialMode,
  onClose,
}: {
  stats: AllStats;
  initialMode: GameModeId;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<GameModeId>(initialMode);
  const current = stats[tab];
  const winRate = current.played > 0 ? Math.round((current.won / current.played) * 100) : 0;
  const maxGuesses = MODE_MAX_GUESSES[tab];
  const maxDist = Math.max(
    1,
    ...Object.values(current.guessDistribution).map((n) => Number(n) || 0),
  );

  return (
    <ModalShell title="Daily Statistics" onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-slate-900 p-1">
          {(['classic', 'cover', 'quote', 'dossier'] as GameModeId[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setTab(m)}
              className={`rounded-lg py-1.5 text-xs font-semibold capitalize transition ${
                tab === m
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            { label: 'Played', value: current.played },
            { label: 'Win %', value: `${winRate}%` },
            { label: 'Streak', value: current.currentStreak, icon: Flame },
            { label: 'Best', value: current.maxStreak, icon: Trophy },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-800 bg-slate-900/75 px-2 py-3"
            >
              <div className="font-mono-num text-xl font-bold text-white">{item.value}</div>
              <div className="mt-0.5 text-[10px] font-semibold uppercase text-slate-400">
                {item.label}
              </div>
            </div>
          ))}
        </div>

        <div>
          <h3 className="mb-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            Guess Distribution
          </h3>
          <div className="space-y-1.5">
            {Array.from({ length: maxGuesses }, (_, i) => i + 1).map((n) => {
              const count = current.guessDistribution[n] ?? 0;
              const widthPct = count > 0 ? Math.max(10, Math.round((count / maxDist) * 100)) : 6;
              return (
                <div key={n} className="flex items-center gap-2 text-xs">
                  <span className="font-mono-num w-4 text-right font-semibold text-slate-400">
                    {n}
                  </span>
                  <div className="flex-1 overflow-hidden rounded-md bg-slate-900">
                    <div
                      style={{ width: `${widthPct}%` }}
                      className={`font-mono-num flex h-6 items-center justify-end rounded-md px-2 text-[11px] font-bold ${
                        count > 0
                          ? 'bg-emerald-500/80 text-slate-950'
                          : 'bg-slate-800/70 text-slate-500'
                      }`}
                    >
                      {count}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

export function ArchiveModal({
  todayKey,
  activeDateKey,
  dailyMap,
  onSelectDate,
  onClose,
}: {
  todayKey: string;
  activeDateKey: string;
  dailyMap: Record<string, DailyProgress>;
  onSelectDate: (dateKey: string) => void;
  onClose: () => void;
}) {
  const days = getPastDateKeys(14);

  return (
    <ModalShell title="Past 14 Days Archive" onClose={onClose}>
      <div className="space-y-2">
        {days.map((dateKey) => {
          const isToday = dateKey === todayKey;
          const isSelected = dateKey === activeDateKey;
          const progress = dailyMap[dateKey];
          const num = getPuzzleNumber(dateKey);

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => {
                onSelectDate(dateKey);
                onClose();
              }}
              className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                isSelected
                  ? 'border-emerald-500/50 bg-emerald-500/10'
                  : 'border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-slate-400" />
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <span className="font-mono-num text-emerald-300">#{num}</span>
                    <span>{formatReadableDate(dateKey)}</span>
                    {isToday && (
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                        TODAY
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'classic', short: 'CL' },
                    { id: 'cover', short: 'CV' },
                    { id: 'quote', short: 'QU' },
                    { id: 'dossier', short: 'DO' },
                  ] as Array<{ id: GameModeId; short: string }>
                ).map(({ id: m, short }) => {
                  const st = progress?.modes?.[m]?.status ?? 'playing';
                  const hasGuesses = (progress?.modes?.[m]?.guesses?.length ?? 0) > 0;
                  return (
                    <span
                      key={m}
                      title={`${m}: ${st}`}
                      className={`inline-flex h-6 items-center gap-1 rounded-md border px-1.5 text-[10px] font-semibold uppercase ${
                        st === 'won'
                          ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                          : st === 'lost'
                            ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                            : hasGuesses
                              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                              : 'border-slate-800 bg-slate-950/70 text-slate-500'
                      }`}
                    >
                      {st === 'won' && <Check className="h-2.5 w-2.5" />}
                      {st === 'lost' && <X className="h-2.5 w-2.5" />}
                      {short}
                    </span>
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>
    </ModalShell>
  );
}
