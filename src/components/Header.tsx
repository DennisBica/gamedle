import {
  BarChart3,
  Calendar,
  Flame,
  Gamepad2,
  HelpCircle,
  Infinity as InfinityIcon,
  RotateCcw,
} from 'lucide-react';
import { formatReadableDate } from '../logic/daily';

interface HeaderProps {
  isUnlimited: boolean;
  isArchive: boolean;
  activeDateKey: string;
  puzzleNumber: number;
  unlimitedStreak: number;
  onToggleUnlimited: () => void;
  onBackToToday: () => void;
  onOpenArchive: () => void;
  onOpenStats: () => void;
  onOpenHelp: () => void;
}

export function Header({
  isUnlimited,
  isArchive,
  activeDateKey,
  puzzleNumber,
  unlimitedStreak,
  onToggleUnlimited,
  onBackToToday,
  onOpenArchive,
  onOpenStats,
  onOpenHelp,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090d16]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/20 to-indigo-500/20 shadow-lg shadow-emerald-950/40">
            <Gamepad2 className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                GAMEDLE
              </h1>
              {isUnlimited ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-indigo-300 uppercase">
                  <InfinityIcon className="h-3 w-3" />
                  Unlimited
                </span>
              ) : (
                <span className="font-mono-num rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  #{puzzleNumber}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              {isUnlimited ? (
                <span className="inline-flex items-center gap-1 text-amber-300/90">
                  <Flame className="h-3.5 w-3.5" />
                  Practice Streak: <strong className="font-mono-num">{unlimitedStreak}</strong>
                </span>
              ) : (
                <span>
                  {formatReadableDate(activeDateKey)}
                  {isArchive && (
                    <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                      ARCHIVE
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {isArchive && !isUnlimited && (
            <button
              type="button"
              onClick={onBackToToday}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
              title="Return to Today's Daily Puzzle"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Today</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleUnlimited}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              isUnlimited
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                : 'border-slate-700/80 bg-slate-800/70 text-slate-300 hover:border-indigo-500/40 hover:text-indigo-200'
            }`}
            title={isUnlimited ? 'Switch back to Daily Puzzles' : 'Play Unlimited Practice'}
          >
            {isUnlimited ? (
              <>
                <Calendar className="h-3.5 w-3.5" />
                <span>Daily</span>
              </>
            ) : (
              <>
                <InfinityIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Unlimited</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenArchive}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-300 transition hover:border-slate-600 hover:text-white"
            title="Past 14 Days Archive"
            aria-label="Open Past Days Archive"
          >
            <Calendar className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-300 transition hover:border-slate-600 hover:text-white"
            title="Statistics"
            aria-label="Open Statistics"
          >
            <BarChart3 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-300 transition hover:border-slate-600 hover:text-white"
            title="How to Play"
            aria-label="How to Play"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
