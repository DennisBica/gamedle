import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Eye, Image as ImageIcon, Lock, Sparkles, X } from 'lucide-react';
import { GameEntry, GameRoundStatus } from '../types/game';
import { compareGuess, formatMaskedTitle } from '../logic/compare';

interface CoverBoardProps {
  guesses: GameEntry[];
  target: GameEntry;
  status: GameRoundStatus;
}

const REVEAL_STAGES = [
  { blur: 20, scale: 1.38, grayscale: 0.85, label: 'Stage 1 — Heavy Blur & Monochrome' },
  { blur: 14, scale: 1.26, grayscale: 0, label: 'Stage 2 — Color Restored' },
  { blur: 9, scale: 1.16, grayscale: 0, label: 'Stage 3 — Medium Focus' },
  { blur: 5, scale: 1.08, grayscale: 0, label: 'Stage 4 — Clearer Focus' },
  { blur: 2.5, scale: 1.03, grayscale: 0, label: 'Stage 5 — Near Clear' },
  { blur: 1, scale: 1.0, grayscale: 0, label: 'Stage 6 — Final Reveal' },
];

function ProceduralCoverArt({ target }: { target: GameEntry }) {
  const decade = `${Math.floor(target.year / 10) * 10}s`;
  const primaryGenre = target.genres[0] ?? 'Video Game';
  const secondaryGenre = target.genres[1] ?? target.perspective;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden p-5 text-white select-none"
      style={{
        background: `radial-gradient(circle at 25% 20%, ${target.accentColor}66 0%, #0f172a 58%, #020617 100%)`,
      }}
    >
      {/* Decorative geometric emblem */}
      <svg
        viewBox="0 0 240 320"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`grad-${target.id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={target.accentColor} stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <circle cx="120" cy="145" r="78" fill="none" stroke={`url(#grad-${target.id})`} strokeWidth="2.5" />
        <circle cx="120" cy="145" r="52" fill={target.accentColor} fillOpacity="0.22" />
        <polygon
          points="120,76 178,180 62,180"
          fill="none"
          stroke={target.accentColor}
          strokeOpacity="0.7"
          strokeWidth="2"
        />
        <line x1="24" y1="246" x2="216" y2="246" stroke="white" strokeOpacity="0.18" strokeWidth="1" />
        <line x1="24" y1="54" x2="216" y2="54" stroke="white" strokeOpacity="0.18" strokeWidth="1" />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
        <span className="rounded bg-black/45 px-2 py-0.5 text-slate-200">{decade} EDITION</span>
        <span className="font-mono-num rounded bg-black/45 px-2 py-0.5 text-emerald-300">
          {target.metacritic} ★
        </span>
      </div>

      <div className="relative z-10 my-auto text-center">
        <div
          className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-black/35 shadow-lg"
          style={{ boxShadow: `0 0 30px ${target.accentColor}55` }}
        >
          <Sparkles className="h-7 w-7 text-white" />
        </div>
        <div className="text-xs font-bold tracking-[0.22em] text-white/90 uppercase">
          {primaryGenre}
        </div>
        <div className="mt-1 text-[10px] tracking-widest text-slate-300 uppercase">
          {secondaryGenre}
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between text-[10px] font-medium text-slate-300">
        <span className="truncate">{target.setting}</span>
        <span className="shrink-0 uppercase opacity-80">{target.mode}</span>
      </div>
    </div>
  );
}

export function CoverBoard({ guesses, target, status }: CoverBoardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [target.id, target.coverUrl]);

  const wrongCount = guesses.filter((g) => g.id !== target.id).length;
  const finished = status !== 'playing';
  const stage = finished
    ? { blur: 0, scale: 1, grayscale: 0, label: 'Full Cover Revealed' }
    : REVEAL_STAGES[Math.min(wrongCount, REVEAL_STAGES.length - 1)];

  const hasOfficialCover = Boolean(target.coverUrl && !imgFailed);
  const newestFirst = [...guesses].reverse();

  const coverClues = [
    {
      threshold: 2,
      label: 'Release Year & Platforms',
      value: `${target.year} • ${target.platforms.join(', ')}`,
    },
    {
      threshold: 3,
      label: 'Genres',
      value: target.genres.join(' / '),
    },
    {
      threshold: 4,
      label: 'Developer Studio',
      value: target.developer,
    },
    {
      threshold: 5,
      label: 'Title Pattern',
      value: formatMaskedTitle(target.title),
      mono: true,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-800/90 bg-[#111827]/95 p-5 shadow-xl md:grid-cols-[240px_1fr]">
        {/* 3:4 Cover Art Frame */}
        <div className="mx-auto w-full max-w-[240px]">
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950 shadow-2xl">
            <div
              className="h-full w-full transition-all duration-500 ease-out"
              style={{
                filter: `blur(${stage.blur}px) grayscale(${stage.grayscale})`,
                transform: `scale(${stage.scale})`,
              }}
            >
              {hasOfficialCover ? (
                <img
                  src={target.coverUrl}
                  alt="Mystery game cover"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover select-none"
                  draggable={false}
                />
              ) : (
                <ProceduralCoverArt target={target} />
              )}
            </div>

            {!finished && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-3 py-2 text-center">
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-semibold text-slate-200 ring-1 ring-white/10">
                  <Eye className="h-3 w-3 text-emerald-400" />
                  {stage.label}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Cover Intel & Clues */}
        <div className="flex flex-col justify-between gap-4">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-emerald-400 uppercase">
                <ImageIcon className="h-4 w-4" />
                <span>Identify the Mystery Cover</span>
              </div>
              <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                {hasOfficialCover ? 'Official IGDB Art' : 'Stylized Poster'}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Each wrong guess zooms out, sharpens focus, and unlocks extra clues below.
              {!hasOfficialCover && (
                <>
                  {' '}
                  Run <code className="rounded bg-slate-800 px-1 py-0.5 text-[11px] text-emerald-300">npm run sync:igdb</code>{' '}
                  to pull official IGDB box art &amp; 500+ extra games.
                </>
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {coverClues.map((clue) => {
              const unlocked = wrongCount >= clue.threshold || finished;
              return (
                <div
                  key={clue.label}
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    unlocked
                      ? 'animate-unredact border-slate-700/80 bg-slate-800/70 text-slate-100'
                      : 'border-slate-800/60 bg-slate-950/40 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold tracking-wider uppercase opacity-75">
                    <span>{clue.label}</span>
                    {!unlocked && (
                      <span className="inline-flex items-center gap-1">
                        <Lock className="h-2.5 w-2.5" />
                        {clue.threshold} misses
                      </span>
                    )}
                  </div>
                  <div
                    className={`mt-1 ${
                      clue.mono ? 'font-mono-num text-[11px] tracking-wider' : 'font-medium'
                    }`}
                  >
                    {unlocked ? clue.value : '••••••••••••'}
                  </div>
                </div>
              );
            })}
          </div>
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
