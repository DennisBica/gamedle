import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  RefreshCw,
  Share2,
  Skull,
  Trophy,
} from 'lucide-react';
import { GameEntry, GameModeId, GameRoundStatus } from '../types/game';
import { buildShareText } from '../logic/compare';
import { formatCountdown, getMsUntilLocalMidnight } from '../logic/daily';

interface ResultCardProps {
  mode: GameModeId;
  status: GameRoundStatus;
  target: GameEntry;
  guesses: GameEntry[];
  maxGuesses: number;
  puzzleNumber: number | null;
  isUnlimited: boolean;
  nextUnfinishedMode: GameModeId | null;
  onNextMode: (mode: GameModeId) => void;
  onNextRandom: () => void;
}

const MODE_LABELS: Record<GameModeId, string> = {
  classic: 'Classic',
  cover: 'Cover',
  quote: 'Quote',
  dossier: 'Dossier',
};

export function ResultCard({
  mode,
  status,
  target,
  guesses,
  maxGuesses,
  puzzleNumber,
  isUnlimited,
  nextUnfinishedMode,
  onNextMode,
  onNextRandom,
}: ResultCardProps) {
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState(() =>
    formatCountdown(getMsUntilLocalMidnight()),
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(formatCountdown(getMsUntilLocalMidnight()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (status === 'playing') return null;

  const won = status === 'won';

  const handleShare = async () => {
    const text = buildShareText(
      mode,
      isUnlimited ? null : puzzleNumber,
      guesses,
      target,
      won,
      maxGuesses,
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div
      className={`animate-card-in overflow-hidden rounded-2xl border p-5 shadow-2xl ${
        won
          ? 'border-emerald-500/45 bg-gradient-to-br from-emerald-950/40 via-[#111827] to-slate-900'
          : 'border-rose-500/40 bg-gradient-to-br from-rose-950/35 via-[#111827] to-slate-900'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {target.coverUrl ? (
            <img
              src={target.coverUrl}
              alt={target.title}
              className="h-16 w-12 shrink-0 rounded-lg border border-slate-700/80 object-cover shadow-md"
            />
          ) : (
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                won
                  ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                  : 'border-rose-400/40 bg-rose-500/20 text-rose-300'
              }`}
            >
              {won ? <Trophy className="h-5 w-5" /> : <Skull className="h-5 w-5" />}
            </div>
          )}
          <div>
            <div className="text-xs font-semibold tracking-wider uppercase text-slate-400">
              {won
                ? `Solved in ${guesses.length} / ${maxGuesses} ${guesses.length === 1 ? 'guess' : 'guesses'}`
                : 'Out of guesses — The answer was'}
            </div>
            <h2 className="font-display mt-0.5 text-xl font-bold text-white sm:text-2xl">
              {target.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              {target.year} • {target.developer} ({target.publisher}) • Metascore{' '}
              <strong className="font-mono-num text-emerald-300">{target.metacritic}</strong>
            </p>
          </div>
        </div>

        {!isUnlimited && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2">
            <Clock className="h-4 w-4 text-slate-400" />
            <div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                Next Daily
              </div>
              <div className="font-mono-num text-xs font-bold text-slate-200">{countdown}</div>
            </div>
          </div>
        )}
      </div>

      {/* Dossier summary pills */}
      <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
        {target.genres.map((g) => (
          <span
            key={g}
            className="rounded-md border border-slate-700/80 bg-slate-800/80 px-2 py-0.5 text-slate-200"
          >
            {g}
          </span>
        ))}
        <span className="rounded-md border border-slate-700/80 bg-slate-800/40 px-2 py-0.5 text-slate-300">
          {target.perspective}
        </span>
        <span className="rounded-md border border-slate-700/80 bg-slate-800/40 px-2 py-0.5 text-slate-300">
          {target.mode}
        </span>
        <span className="rounded-md border border-slate-700/80 bg-slate-800/40 px-2 py-0.5 text-slate-400">
          {target.platforms.join(' / ')}
        </span>
      </div>

      {target.quote && (
        <p className="mt-3 rounded-xl border border-slate-800/80 bg-slate-950/55 px-3.5 py-2.5 text-xs italic text-slate-300">
          &ldquo;{target.quote}&rdquo; —{' '}
          <span className="not-italic text-slate-400">{target.quoteSpeaker}</span>
        </p>
      )}

      {/* Action Buttons */}
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" />
              <span>Copied Result!</span>
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" />
              <span>Share Result</span>
            </>
          )}
        </button>

        {isUnlimited ? (
          <button
            type="button"
            onClick={onNextRandom}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/20 px-4 py-2.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/30"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Play Next Random Game</span>
          </button>
        ) : (
          nextUnfinishedMode && (
            <button
              type="button"
              onClick={() => onNextMode(nextUnfinishedMode)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/90 px-4 py-2.5 text-xs font-semibold text-white transition hover:border-emerald-500/50 hover:bg-slate-800"
            >
              <span>Play {MODE_LABELS[nextUnfinishedMode]} Mode</span>
              <ArrowRight className="h-4 w-4 text-emerald-400" />
            </button>
          )
        )}
      </div>
    </div>
  );
}
